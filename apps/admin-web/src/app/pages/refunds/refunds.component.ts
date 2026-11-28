import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AdminRefund } from '../../core/models/admin.model';

@Component({
  selector: 'app-admin-refunds',
  templateUrl: './refunds.component.html',
  styleUrl: './refunds.component.scss',
})
export class RefundsComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  readonly items = signal<AdminRefund[]>([]);
  readonly loading = signal(true);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly status = signal('ALL');

  readonly statuses = ['ALL', 'REQUESTED', 'PROCESSED', 'REJECTED'];
  readonly requestedCount = computed(() => this.items().filter((row) => row.status === 'REQUESTED').length);
  readonly pendingAmount = computed(() =>
    this.items().filter((row) => row.status === 'REQUESTED').reduce((sum, row) => sum + row.amount, 0),
  );
  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const status = this.status();
    return this.items().filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false;
      if (!term) return true;
      return (
        row.orderNumber.toLowerCase().includes(term) ||
        (row.reason ?? '').toLowerCase().includes(term) ||
        (row.providerRefundId ?? '').toLowerCase().includes(term)
      );
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.refunds().subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load refunds');
        this.loading.set(false);
      },
    });
  }

  process(row: AdminRefund, approve: boolean): void {
    if (approve && !confirm(`Refund ₹${row.amount} for order ${row.orderNumber} via the configured provider?`)) return;
    this.message.set(null);
    this.error.set(null);
    this.api.processRefund(row.id, approve).subscribe({
      next: () => {
        this.message.set(approve ? 'Refund processed' : 'Refund rejected');
        this.load();
      },
      error: (error: unknown) =>
        this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Refund failed'),
    });
  }

  statusClass(status: string): string {
    return `badge--${status.toLowerCase()}`;
  }
}
