import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AdminOrder } from '../../core/models/admin.model';
import { AdminApiService } from '../../core/services/admin-api.service';

@Component({
  selector: 'app-admin-orders',
  imports: [DatePipe],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
})
export class AdminOrdersComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  readonly orders = signal<AdminOrder[]>([]);
  private readonly allOrders = signal<AdminOrder[]>([]);
  readonly loading = signal(true);
  readonly message = signal<string | null>(null);
  readonly carriers = signal<Record<string, string>>({});
  readonly trackings = signal<Record<string, string>>({});
  readonly statusFilter = signal('ACTIVE');
  readonly page = signal(0);
  readonly totalPages = signal(0);

  readonly awaitingPayment = computed(() =>
    this.orders().filter((order) => order.paymentStatus.startsWith('PENDING')).length,
  );
  readonly toShip = computed(() =>
    this.orders().filter((order) => order.status === 'PAID' || order.status === 'PROCESSING').length,
  );

  readonly statuses = [
    'PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED',
    'REFUND_REQUESTED', 'REFUNDED',
  ];
  readonly filters = [
    { value: 'ACTIVE', label: 'Active orders' },
    { value: '', label: 'All statuses' },
    ...this.statuses.map((status) => ({ value: status, label: status })),
  ];
  private readonly closedStatuses = ['SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];

  private isActive(status: string): boolean {
    return !this.closedStatuses.includes(status);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.orders(0, '').subscribe({
      next: (page) => {
        this.allOrders.set(page.content);
        this.totalPages.set(page.totalPages);
        this.applyFilter();
        this.loading.set(false);
      },
      error: () => { this.message.set('Could not load orders'); this.loading.set(false); },
    });
  }

  /** Filters the already-loaded orders in place — no API call, loading flash or page jump. */
  private applyFilter(): void {
    const filter = this.statusFilter();
    const rows = this.allOrders();
    this.orders.set(
      filter === 'ACTIVE' ? rows.filter((o) => this.isActive(o.status))
        : filter === '' ? rows
          : rows.filter((o) => o.status === filter),
    );
  }

  onFilter(status: string): void {
    this.statusFilter.set(status);
    this.page.set(0);
    this.applyFilter();
  }

  nextPage(delta: number): void {
    const target = this.page() + delta;
    if (target < 0 || target >= this.totalPages()) return;
    this.page.set(target);
    this.load();
  }

  changeStatus(order: AdminOrder, status: string): void {
    this.api.updateOrderStatus(order.orderNumber, status).subscribe({
      next: () => {
        this.allOrders.update((rows) => rows.map((row) =>
          row.orderNumber === order.orderNumber ? { ...row, status } : row));
        this.applyFilter();
        this.message.set('Status updated.');
      },
      error: (error: unknown) => {
        this.message.set(this.errorMessage(error));
        this.load();
      },
    });
  }

  carrierFor(orderNumber: string): string {
    return this.carriers()[orderNumber] ?? 'Blue Dart';
  }

  trackingFor(orderNumber: string): string {
    return this.trackings()[orderNumber] ?? '';
  }

  setCarrier(orderNumber: string, value: string): void {
    this.carriers.update((values) => ({ ...values, [orderNumber]: value }));
  }

  setTracking(orderNumber: string, value: string): void {
    this.trackings.update((values) => ({ ...values, [orderNumber]: value }));
  }

  ship(order: AdminOrder, carrierInput: HTMLInputElement, trackingInput: HTMLInputElement): void {
    const trackingNumber = trackingInput.value.trim();
    if (!trackingNumber) {
      this.message.set('Enter a tracking number first.');
      return;
    }
    const carrierName = carrierInput.value.trim() || 'Blue Dart';
    this.api.createShipment(order.orderNumber, carrierName, trackingNumber).subscribe({
      next: () => {
        this.allOrders.update((rows) => rows.map((row) => row.orderNumber === order.orderNumber
          ? { ...row, status: 'SHIPPED', shipment: { carrier: carrierName, trackingNumber, status: 'SHIPPED' } }
          : row));
        // A shipped order is done from the fulfilment list, whatever filter is selected.
        this.orders.update((rows) => rows.filter((row) => row.orderNumber !== order.orderNumber));
        trackingInput.value = '';
        this.trackings.update((values) => ({ ...values, [order.orderNumber]: '' }));
        this.message.set('Shipment added. Order moved out of the list.');
      },
      error: (error: unknown) => this.message.set(this.errorMessage(error)),
    });
  }

  refund(refundId: number, approve: boolean): void {
    this.api.processRefund(refundId, approve).subscribe({
      next: () => { this.message.set(approve ? 'Refund processed with Razorpay.' : 'Refund rejected.'); this.load(); },
      error: (error: unknown) => this.message.set(this.errorMessage(error)),
    });
  }

  private errorMessage(error: unknown): string {
    return (error as { error?: { message?: string } })?.error?.message ?? 'Action failed';
  }
}
