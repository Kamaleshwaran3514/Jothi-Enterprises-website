import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrderSummary } from '../../core/models/order.model';
import { ShoppingService } from '../../core/services/shopping.service';

@Component({
  selector: 'app-orders-page',
  imports: [RouterLink, DatePipe],
  templateUrl: './orders-page.component.html',
  styleUrl: './orders-page.component.scss',
})
export class OrdersPageComponent implements OnInit {
  private readonly shopping = inject(ShoppingService);

  readonly orders = signal<OrderSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly page = signal(0);
  readonly totalPages = signal(0);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.shopping.orders(this.page(), 10).subscribe({
      next: (result) => {
        this.orders.set(result.content);
        this.totalPages.set(result.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages() }, (_, index) => index);
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }
}
