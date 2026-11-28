import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Order } from '../../core/models/order.model';
import { ShoppingService } from '../../core/services/shopping.service';

@Component({
  selector: 'app-order-detail',
  imports: [RouterLink, DatePipe],
  templateUrl: './order-detail.component.html',
  styleUrl: './order-detail.component.scss',
})
export class OrderDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly shopping = inject(ShoppingService);
  private readonly router = inject(Router);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly busy = signal(false);
  readonly message = signal<string | null>(null);
  readonly refundReason = 'Item not as expected';
  readonly paymentResult = this.route.snapshot.queryParamMap.get('payment');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const orderNumber = this.route.snapshot.paramMap.get('orderNumber') ?? '';
    this.loading.set(true);
    this.shopping.order(orderNumber).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  readonly cancelDialog = signal(false);
  readonly cancelReason = signal('');

  openCancelDialog(): void {
    this.cancelReason.set('');
    this.cancelDialog.set(true);
  }

  closeCancelDialog(): void {
    this.cancelDialog.set(false);
  }

  cancel(): void {
    const order = this.order();
    if (!order) return;
    if (!this.cancelReason().trim()) {
      this.message.set('Please enter a reason for cancelling.');
      return;
    }
    this.busy.set(true);
    this.shopping.cancelOrder(order.orderNumber, this.cancelReason().trim()).subscribe({
      next: () => {
        this.busy.set(false);
        this.cancelDialog.set(false);
        void this.router.navigate(['/order-cancelled'], { queryParams: { order: order.orderNumber } });
      },
      error: (error: unknown) => {
        this.message.set(this.errorMessage(error));
        this.busy.set(false);
      },
    });
  }

  requestRefund(): void {
    const order = this.order();
    if (!order) return;
    this.busy.set(true);
    this.shopping.requestRefund(order.orderNumber, this.refundReason).subscribe({
      next: () => {
        this.message.set('Refund requested. Jothi Enterprises will review it.');
        this.busy.set(false);
        this.load();
      },
      error: (error: unknown) => {
        this.message.set(this.errorMessage(error));
        this.busy.set(false);
      },
    });
  }

  downloadInvoice(): void {
    const order = this.order();
    if (!order) return;
    this.shopping.downloadInvoice(order.orderNumber).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${order.orderNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  private errorMessage(error: unknown): string {
    return (error as { error?: { message?: string } })?.error?.message ?? 'Action could not be completed';
  }
}
