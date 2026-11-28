import { effect, Injectable, inject, signal } from '@angular/core';
import { Cart, WishlistItem } from '../models/shopping.model';
import { AuthService } from './auth.service';
import { ShoppingService } from './shopping.service';

/** Small client-side cache for header badge counts. The server remains the source of truth. */
@Injectable({ providedIn: 'root' })
export class ShoppingStateService {
  private readonly shopping = inject(ShoppingService);
  private readonly auth = inject(AuthService);

  readonly cartCount = signal(0);
  readonly wishlistCount = signal(0);
  readonly wishlistItems = signal<WishlistItem[]>([]);

  constructor() {
    effect(() => {
      if (this.auth.user()) {
        this.refresh();
      } else {
        this.cartCount.set(0);
        this.wishlistCount.set(0);
        this.wishlistItems.set([]);
      }
    });
  }

  refresh(): void {
    this.shopping.cart().subscribe({
      next: (cart) => this.setCart(cart),
      error: () => this.cartCount.set(0),
    });
    this.shopping.wishlist().subscribe({
      next: (items) => this.setWishlist(items),
      error: () => {
        this.wishlistCount.set(0);
        this.wishlistItems.set([]);
      },
    });
  }

  setCart(cart: Cart): void {
    this.cartCount.set(cart.itemCount);
  }

  setWishlist(items: WishlistItem[]): void {
    this.wishlistCount.set(items.length);
    this.wishlistItems.set(items);
  }
}
