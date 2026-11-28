import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AdminPayment } from '../../core/models/admin.model';

@Component({
  selector: 'app-admin-payments',
  templateUrl: './payments.component.html',
  styleUrl: './payments.component.scss',
})
export class PaymentsComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  readonly items = signal<AdminPayment[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly status = signal('ALL');

  readonly statuses = ['ALL', 'PENDING', 'PENDING_COD', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'];
  readonly verifiedCount = computed(() => this.items().filter((row) => row.signatureVerified).length);
  readonly capturedTotal = computed(() =>
    this.items().filter((row) => row.status === 'CAPTURED').reduce((sum, row) => sum + row.amount, 0),
  );
  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const status = this.status();
    return this.items().filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false;
      if (!term) return true;
      return (
        row.orderNumber.toLowerCase().includes(term) ||
        row.provider.toLowerCase().includes(term) ||
        (row.method ?? '').toLowerCase().includes(term)
      );
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.payments().subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load payment records');
        this.loading.set(false);
      },
    });
  }

  statusClass(status: string): string {
    return `badge--${status.toLowerCase()}`;
  }
}
