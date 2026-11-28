import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Address, AddressRequest, Cart } from '../../core/models/shopping.model';
import { RazorpayService } from '../../core/services/razorpay.service';
import { ShoppingService } from '../../core/services/shopping.service';

@Component({
  selector: 'app-checkout',
  imports: [FormsModule, RouterLink],
  templateUrl: './checkout.page.html',
  styleUrl: './checkout.page.scss',
})
export class CheckoutPage implements OnInit {
  private readonly shopping = inject(ShoppingService);
  private readonly razorpay = inject(RazorpayService);
  private readonly router = inject(Router);

  readonly addresses = signal<Address[]>([]);
  readonly cart = signal<Cart | null>(null);
  readonly selectedAddress = signal<number | null>(null);
  readonly paymentMethod = signal<'ONLINE' | 'COD'>('ONLINE');
  readonly loading = signal(true);
  readonly placing = signal(false);
  readonly message = signal<string | null>(null);

  newAddress: AddressRequest = {
    label: 'Home', recipientName: '', phone: '', line1: '', line2: '', landmark: '',
    city: '', state: '', postalCode: '', country: 'IN', defaultAddress: true,
  };

  ngOnInit(): void {
    this.shopping.cart().subscribe({
      next: (cart) => { this.cart.set(cart); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
    this.loadAddresses();
  }

  loadAddresses(): void {
    this.shopping.addresses().subscribe((addresses) => {
      this.addresses.set(addresses);
      if (!this.selectedAddress() && addresses.length) this.selectedAddress.set(addresses[0].id);
    });
  }

  addAddress(): void {
    this.shopping.addAddress(this.newAddress).subscribe({
      next: () => { this.message.set('Address added.'); this.loadAddresses(); },
      error: (error: unknown) => this.message.set((error as { error?: { message?: string } })?.error?.message ?? 'Could not add address'),
    });
  }

  async placeOrder(): Promise<void> {
    const addressId = this.selectedAddress();
    if (!addressId) { this.message.set('Select or add a delivery address.'); return; }
    this.placing.set(true);
    this.message.set(null);

    const method = this.paymentMethod();
    this.shopping.placeOrder(addressId, undefined, method).subscribe({
      next: async (result) => {
        if (method === 'COD') {
          await this.router.navigate(['/orders', result.order.orderNumber], { queryParams: { payment: 'cod' } });
          return;
        }
        if (!result.payment.enabled) {
          await this.router.navigate(['/orders', result.order.orderNumber], { queryParams: { payment: 'pending' } });
          return;
        }
        try {
          await this.razorpay.open(result.payment, (payment) => {
            this.shopping.verifyPayment(payment).subscribe({
              next: () => void this.router.navigate(['/orders', result.order.orderNumber]),
              error: () => this.message.set('Payment verification failed.'),
            });
          });
          this.placing.set(false);
        } catch {
          this.message.set('Payment provider unavailable. Your order is pending.');
          this.placing.set(false);
        }
      },
      error: (error: unknown) => {
        this.message.set((error as { error?: { message?: string } })?.error?.message ?? 'Could not place order');
        this.placing.set(false);
      },
    });
  }
}
