import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cart } from '../../core/models/shopping.model';
import { ShoppingService } from '../../core/services/shopping.service';
import { ShoppingStateService } from '../../core/services/shopping-state.service';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.scss',
})
export class CartPageComponent implements OnInit {
  private readonly shopping = inject(ShoppingService);
  private readonly state = inject(ShoppingStateService);

  readonly cart = signal<Cart | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly couponError = signal<string | null>(null);
  readonly busy = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.shopping.cart().subscribe({
      next: (cart) => {
        this.cart.set(cart);
        this.state.setCart(cart);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  update(variantId: number, quantity: number): void {
    if (quantity < 1) return;
    this.busy.set(true);
    this.shopping.updateCartItem(variantId, quantity).subscribe({
      next: (cart) => this.applyResult(cart),
      error: () => this.busy.set(false),
    });
  }

  remove(variantId: number): void {
    this.busy.set(true);
    this.shopping.removeCartItem(variantId).subscribe({
      next: (cart) => this.applyResult(cart),
      error: () => this.busy.set(false),
    });
  }

  clear(): void {
    this.busy.set(true);
    this.shopping.clearCart().subscribe({
      next: (cart) => this.applyResult(cart),
      error: () => this.busy.set(false),
    });
  }

  applyCoupon(value: string): void {
    const code = value.trim();
    if (!code) return;
    this.couponError.set(null);
    this.busy.set(true);
    this.shopping.applyCoupon(code).subscribe({
      next: (cart) => this.applyResult(cart),
      error: (error: unknown) => {
        this.couponError.set((error as { error?: { message?: string } })?.error?.message ?? 'Invalid coupon code');
        this.busy.set(false);
      },
    });
  }

  removeCoupon(): void {
    this.busy.set(true);
    this.shopping.removeCoupon().subscribe({
      next: (cart) => this.applyResult(cart),
      error: () => this.busy.set(false),
    });
  }

  private applyResult(cart: Cart): void {
    this.cart.set(cart);
    this.state.setCart(cart);
    this.busy.set(false);
  }
}
