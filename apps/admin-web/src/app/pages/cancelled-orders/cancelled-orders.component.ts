import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AdminApiService } from '../../core/services/admin-api.service';

interface CancelledOrder { orderNumber: string; total: number; paymentStatus: string; createdAt: string; reason: string }

@Component({
  selector: 'app-cancelled-orders',
  imports: [DatePipe],
  templateUrl: './cancelled-orders.component.html',
  styleUrl: './cancelled-orders.component.scss',
})
export class CancelledOrdersComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  readonly orders = signal<CancelledOrder[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.api.cancelledOrders().subscribe({
      next: (rows) => { this.orders.set(rows); this.loading.set(false); },
      error: () => { this.error.set('Could not load cancelled orders'); this.loading.set(false); },
    });
  }
}
