import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WishlistItem } from '../../core/models/shopping.model';
import { ProductService } from '../../core/services/product.service';
import { ShoppingService } from '../../core/services/shopping.service';
import { ShoppingStateService } from '../../core/services/shopping-state.service';

@Component({
  selector: 'app-wishlist-page',
  imports: [RouterLink],
  templateUrl: './wishlist-page.component.html',
  styleUrl: './wishlist-page.component.scss',
})
export class WishlistPageComponent implements OnInit {
  private readonly shopping = inject(ShoppingService);
  private readonly products = inject(ProductService);
  private readonly state = inject(ShoppingStateService);

  readonly items = signal<WishlistItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly notice = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.shopping.wishlist().subscribe({
      next: (items) => {
        this.items.set(items);
        this.state.setWishlist(items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  remove(productId: number): void {
    this.shopping.removeFromWishlist(productId).subscribe({
      next: (items) => {
        this.items.set(items);
        this.state.setWishlist(items);
      },
    });
  }

  addToCart(item: WishlistItem): void {
    this.products.getBySlug(item.slug).subscribe((detail) => {
      const variant = detail.variants[0];
      if (!variant) {
        this.notice.set('This product has no purchasable variant yet.');
        return;
      }
      this.shopping.addToCart(variant.id).subscribe((cart) => {
        this.state.setCart(cart);
        this.notice.set(`${item.name} added to your cart.`);
      });
    });
  }
}
