import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Cart } from '../../core/models/shopping.model';
import { ShoppingService } from '../../core/services/shopping.service';

@Component({
  selector: 'app-cart',
  imports: [FormsModule, RouterLink],
  templateUrl: './cart.page.html',
  styleUrl: './cart.page.scss',
})
export class CartPage implements OnInit {
  private readonly shopping = inject(ShoppingService);
  private readonly router = inject(Router);

  readonly cart = signal<Cart | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);
  coupon = '';

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.shopping.cart().subscribe({
      next: (cart) => { this.cart.set(cart); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  update(variantId: number, quantity: number): void {
    if (quantity < 1) return;
    this.busy.set(true);
    this.shopping.updateCartItem(variantId, quantity).subscribe({
      next: (cart) => { this.cart.set(cart); this.busy.set(false); },
      error: () => this.busy.set(false),
    });
  }

  remove(variantId: number): void {
    this.shopping.removeCartItem(variantId).subscribe((cart) => this.cart.set(cart));
  }

  applyCoupon(): void {
    if (!this.coupon.trim()) return;
    this.shopping.applyCoupon(this.coupon.trim()).subscribe({
      next: (cart) => { this.cart.set(cart); this.coupon = ''; this.notice.set('Coupon applied.'); },
      error: (error: unknown) => this.notice.set((error as { error?: { message?: string } })?.error?.message ?? 'Invalid coupon'),
    });
  }

  checkout(): void { void this.router.navigate(['/checkout']); }
}
