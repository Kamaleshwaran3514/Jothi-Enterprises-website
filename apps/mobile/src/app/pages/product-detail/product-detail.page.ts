import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductDetail } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { ShoppingService } from '../../core/services/shopping.service';

@Component({
  selector: 'app-product-detail',
  imports: [],
  templateUrl: './product-detail.page.html',
  styleUrl: './product-detail.page.scss',
})
export class ProductDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly products = inject(ProductService);
  private readonly shopping = inject(ShoppingService);
  private readonly auth = inject(AuthService);

  readonly product = signal<ProductDetail | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);

  goBack(): void {
    void this.router.navigate(['/tabs/shop']);
  }

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.products.getBySlug(slug).subscribe({
      next: (product) => { this.product.set(product); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  addToCart(): void {
    if (!this.requireLogin()) return;
    const variant = this.product()?.variants[0];
    if (!variant) {
      this.notice.set('No purchasable variant available.');
      return;
    }
    this.busy.set(true);
    this.shopping.addToCart(variant.id).subscribe({
      next: () => { this.notice.set('Added to cart.'); this.busy.set(false); },
      error: () => { this.notice.set('Could not add to cart.'); this.busy.set(false); },
    });
  }

  toggleWishlist(): void {
    if (!this.requireLogin()) return;
    const id = this.product()?.id;
    if (!id) return;
    this.shopping.addToWishlist(id).subscribe(() => this.notice.set('Saved to wishlist.'));
  }

  private requireLogin(): boolean {
    if (this.auth.isLoggedIn()) return true;
    void this.router.navigate(['/tabs/profile']);
    return false;
  }
}
