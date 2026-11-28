import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Address, CheckoutSummary } from '../../core/models/shopping.model';
import { RazorpayService } from '../../core/services/razorpay.service';
import { ShoppingService } from '../../core/services/shopping.service';
import { ShoppingStateService } from '../../core/services/shopping-state.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-checkout-page',
  imports: [RouterLink],
  templateUrl: './checkout-page.component.html',
  styleUrl: './checkout-page.component.scss',
})
export class CheckoutPageComponent implements OnInit {
  private readonly shopping = inject(ShoppingService);
  private readonly razorpay = inject(RazorpayService);
  private readonly state = inject(ShoppingStateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly addresses = signal<Address[]>([]);
  readonly summary = signal<CheckoutSummary | null>(null);
  readonly selectedAddress = signal<number | null>(null);
  readonly paymentMethod = signal<'ONLINE' | 'COD'>('COD');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly placing = signal(false);
  readonly actionError = signal<string | null>(null);
  readonly whatsappUrl = `https://wa.me/${environment.whatsappNumber}`;

  ngOnInit(): void {
    this.shopping.addresses().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        const requestedId = Number(this.route.snapshot.queryParamMap.get('addressId'));
        const preferred = addresses.find((address) => address.id === requestedId)
          ?? addresses.find((address) => address.defaultAddress) ?? addresses[0];
        this.selectedAddress.set(preferred?.id ?? null);
        this.loadSummary();
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Could not load your addresses.');
      },
    });
  }

  loadSummary(): void {
    this.loading.set(true);
    this.error.set(null);
    this.shopping.checkoutSummary(this.selectedAddress() ?? undefined).subscribe({
      next: (summary) => {
        this.summary.set(summary);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Checkout is unavailable');
        this.summary.set(null);
        this.loading.set(false);
      },
    });
  }

  onAddressChange(value: string): void {
    this.selectedAddress.set(value ? Number(value) : null);
    this.loadSummary();
  }

  async placeOrder(): Promise<void> {
    const addressId = this.selectedAddress();
    if (!addressId) {
      this.actionError.set('Select a delivery address first.');
      return;
    }
    this.placing.set(true);
    this.actionError.set(null);

    const method = this.paymentMethod();
    this.shopping.placeOrder(addressId, undefined, method).subscribe({
      next: async (result) => {
        this.state.refresh();
        if (method === 'COD') {
          await this.router.navigate(['/order-success'], {
            queryParams: { order: result.order.orderNumber, payment: 'cod' },
          });
          return;
        }
        if (!result.payment.enabled) {
          await this.router.navigate(['/order-success'], {
            queryParams: { order: result.order.orderNumber, payment: 'pending' },
          });
          return;
        }
        try {
          await this.razorpay.open(result.payment, (payment) => {
            this.shopping.verifyPayment(payment).subscribe({
              next: () => void this.router.navigate(['/order-success'], {
                queryParams: { order: result.order.orderNumber, payment: 'success' },
              }),
              error: (error: unknown) => this.fail(error),
            });
          });
          this.placing.set(false);
        } catch {
          this.actionError.set('The payment provider could not be loaded. Your order is saved as pending.');
          this.placing.set(false);
        }
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  private fail(error: unknown): void {
    this.actionError.set((error as { error?: { message?: string } })?.error?.message
      ?? 'Could not complete the order. Please try again.');
    this.placing.set(false);
  }
}
