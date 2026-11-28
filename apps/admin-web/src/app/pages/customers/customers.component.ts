import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminCustomer } from '../../core/models/admin.model';
import { AdminApiService } from '../../core/services/admin-api.service';

@Component({
  selector: 'app-admin-customers',
  imports: [DatePipe],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.scss',
})
export class AdminCustomersComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  readonly customers = signal<AdminCustomer[]>([]);
  readonly loading = signal(true);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly search = signal('');
  readonly status = signal('ALL');

  readonly statuses = ['ALL', 'ACTIVE', 'DISABLED', 'LOCKED'];
  readonly activeCount = computed(() => this.customers().filter((customer) => customer.enabled && !customer.locked).length);
  readonly lockedCount = computed(() => this.customers().filter((customer) => customer.locked).length);
  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const status = this.status();
    return this.customers().filter((customer) => {
      const state = customer.locked ? 'LOCKED' : customer.enabled ? 'ACTIVE' : 'DISABLED';
      if (status !== 'ALL' && state !== status) return false;
      if (!term) return true;
      return (
        customer.fullName.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        (customer.phone ?? '').includes(term)
      );
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.message.set(null);
    this.api.customers(this.page()).subscribe({
      next: (page) => {
        this.customers.set(page.content);
        this.totalPages.set(page.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load customers');
        this.loading.set(false);
      },
    });
  }

  nextPage(delta: number): void {
    const target = this.page() + delta;
    if (target < 0 || target >= this.totalPages()) return;
    this.page.set(target);
    this.load();
  }

  setStatus(customer: AdminCustomer, enabled: boolean, locked: boolean): void {
    this.error.set(null);
    this.api.setCustomerStatus(customer.id, enabled, locked).subscribe({
      next: () => {
        this.message.set('Customer updated');
        this.load();
      },
      error: () => this.error.set('Could not update customer'),
    });
  }

  statusClass(customer: AdminCustomer): string {
    if (customer.locked) return 'badge--locked';
    return customer.enabled ? 'badge--active' : 'badge--disabled';
  }

  statusLabel(customer: AdminCustomer): string {
    if (customer.locked) return 'Locked';
    return customer.enabled ? 'Active' : 'Disabled';
  }
}
