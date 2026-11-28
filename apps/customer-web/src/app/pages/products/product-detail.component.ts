import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProductDetail } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { ShoppingService } from '../../core/services/shopping.service';
import { ShoppingStateService } from '../../core/services/shopping-state.service';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
})
export class ProductDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly products = inject(ProductService);
  private readonly shopping = inject(ShoppingService);
  private readonly state = inject(ShoppingStateService);
  private readonly auth = inject(AuthService);

  readonly product = signal<ProductDetail | null>(null);
  readonly selectedImage = signal('');
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);
  readonly rating = signal(5);
  readonly reviewTitle = signal('');
  readonly reviewComment = signal('');
  readonly reviewBusy = signal(false);

  submitReview(): void {
    const product = this.product();
    if (!product) return;
    if (!this.auth.isLoggedIn()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: `/product/${product.slug}` } });
      return;
    }
    this.reviewBusy.set(true);
    this.products.addReview(product.slug, {
      rating: this.rating(), title: this.reviewTitle(), comment: this.reviewComment(),
    }).subscribe({
      next: () => {
        this.reviewBusy.set(false);
        this.reviewTitle.set('');
        this.reviewComment.set('');
        this.notice.set('Thank you — your review was submitted.');
      },
      error: () => {
        this.reviewBusy.set(false);
        this.notice.set('Could not submit your review. Please try again.');
      },
    });
  }

  get saved(): boolean {
    const product = this.product();
    return !!product && this.state.wishlistItems().some((item) => item.productId === product.id);
  }

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.loading.set(true);
    this.error.set(false);

    this.products.getBySlug(slug).subscribe({
      next: (product) => {
        this.product.set(product);
        this.selectedImage.set(product.images[0]?.url || '/brand/logo-mark.svg');
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  selectImage(url: string): void {
    this.selectedImage.set(url);
  }

  addToCart(): void {
    const product = this.product();
    if (!product || !this.requireLogin()) return;
    const variant = product.variants[0];
    if (!variant) {
      this.notice.set('No purchasable variant available.');
      return;
    }
    this.busy.set(true);
    this.shopping.addToCart(variant.id).subscribe({
      next: (cart) => {
        this.state.setCart(cart);
        this.notice.set('Added to cart.');
        this.busy.set(false);
      },
      error: () => {
        this.notice.set('Could not add to cart.');
        this.busy.set(false);
      },
    });
  }

  toggleWishlist(): void {
    const product = this.product();
    if (!product || !this.requireLogin()) return;
    const operation = this.saved
      ? this.shopping.removeFromWishlist(product.id)
      : this.shopping.addToWishlist(product.id);
    operation.subscribe((items) => this.state.setWishlist(items));
  }

  private requireLogin(): boolean {
    if (this.auth.isLoggedIn()) return true;
    void this.router.navigate(['/login']);
    return false;
  }
}
