import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AdminReport } from '../../core/models/admin.model';

@Component({
  selector: 'app-admin-reports',
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  readonly data = signal<AdminReport | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly metrics = computed(() => {
    const report = this.data();
    if (!report) return [];
    return [
      { label: 'Revenue', value: `₹${report.revenue}`, note: 'Across all orders' },
      { label: 'Total orders', value: `${report.totalOrders}`, note: 'All time' },
      { label: 'Paid orders', value: `${report.paidOrders}`, note: 'Payment captured' },
      { label: 'Pending payments', value: `${report.pendingOrders}`, note: 'Awaiting payment' },
      { label: 'COD orders', value: `${report.codOrders}`, note: 'Pay on delivery' },
      { label: 'Cancelled', value: `${report.cancelledOrders}`, note: 'Cancelled orders' },
      { label: 'Customers', value: `${report.totalCustomers}`, note: 'Registered accounts' },
      { label: 'Low stock items', value: `${report.lowStockItems}`, note: 'Need replenishment' },
    ];
  });

  readonly orderMix = computed(() => {
    const report = this.data();
    if (!report) return [];
    const rows = [
      { label: 'Paid', count: report.paidOrders, modifier: 'paid' },
      { label: 'Pending', count: report.pendingOrders, modifier: 'pending' },
      { label: 'COD', count: report.codOrders, modifier: 'cod' },
      { label: 'Cancelled', count: report.cancelledOrders, modifier: 'cancelled' },
    ];
    return rows.map((row) => ({
      ...row,
      share: report.totalOrders > 0 ? Math.round((row.count / report.totalOrders) * 100) : 0,
    }));
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.reports().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load reports');
        this.loading.set(false);
      },
    });
  }
}
