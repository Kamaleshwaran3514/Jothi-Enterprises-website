import { Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { ShoppingService } from '../../core/services/shopping.service';
import { ShoppingStateService } from '../../core/services/shopping-state.service';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
})
export class ProductCardComponent {
  readonly product = input.required<Product>();

  private readonly shopping = inject(ShoppingService);
  private readonly products = inject(ProductService);
  private readonly state = inject(ShoppingStateService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);

  get badge(): string | null {
    const product = this.product();
    if (product.featured) return 'Featured';
    if (product.newArrival) return 'New';
    return null;
  }

  get saved(): boolean {
    return this.state.wishlistItems().some((item) => item.productId === this.product().id);
  }

  addToCart(): void {
    if (!this.requireLogin()) return;
    this.busy.set(true);
    this.notice.set(null);
    this.products.getBySlug(this.product().slug).subscribe((detail) => {
      const variant = detail.variants[0];
      if (!variant) {
        this.notice.set('No purchasable variant available.');
        this.busy.set(false);
        return;
      }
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
    });
  }

  toggleWishlist(): void {
    if (!this.requireLogin()) return;
    const productId = this.product().id;
    const operation = this.saved
      ? this.shopping.removeFromWishlist(productId)
      : this.shopping.addToWishlist(productId);
    operation.subscribe((items) => this.state.setWishlist(items));
  }

  private requireLogin(): boolean {
    if (this.auth.isLoggedIn()) {
      return true;
    }
    void this.router.navigate(['/login']);
    return false;
  }
}
