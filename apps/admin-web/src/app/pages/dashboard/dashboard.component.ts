import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Dashboard } from '../../core/models/admin.model';
import { AdminApiService } from '../../core/services/admin-api.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly api = inject(AdminApiService);
  private readonly http = inject(HttpClient);

  readonly data = signal<Dashboard | null>(null);
  readonly loading = signal(true);
  readonly backend = signal<'checking' | 'online' | 'offline'>('checking');
  readonly error = signal<string | null>(null);

  readonly metrics = computed(() => {
    const data = this.data();
    if (!data) return [];
    return [
      { label: 'Total sales', value: data.totalOrders.toLocaleString('en-IN'), note: 'All orders' },
      { label: 'Revenue', value: `₹${data.totalRevenue.toLocaleString('en-IN')}`, note: 'Paid orders only' },
      { label: 'Customers', value: data.totalCustomers.toLocaleString('en-IN'), note: 'Registered accounts' },
      { label: 'Products', value: data.totalProducts.toLocaleString('en-IN'), note: 'Live catalogue' },
      { label: 'Low stock', value: data.lowStockItems.toLocaleString('en-IN'), note: 'Below threshold' },
      { label: 'Pending payments', value: data.pendingPayments.toLocaleString('en-IN'), note: 'Awaiting payment' },
    ];
  });

  constructor() {
    this.http.get(`${environment.apiBaseUrl}/health`).subscribe({
      next: () => this.backend.set('online'),
      error: () => this.backend.set('offline'),
    });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.dashboard().subscribe({
      next: (data) => { this.data.set(data); this.loading.set(false); },
      error: () => { this.error.set('Could not load dashboard data'); this.loading.set(false); },
    });
  }
}
