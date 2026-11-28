import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrderSummary } from '../../core/models/order.model';
import { ShoppingService } from '../../core/services/shopping.service';

@Component({
  selector: 'app-orders',
  imports: [DatePipe, RouterLink],
  templateUrl: './orders.page.html',
  styleUrl: './orders.page.scss',
})
export class OrdersPage implements OnInit {
  private readonly shopping = inject(ShoppingService);
  readonly orders = signal<OrderSummary[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.shopping.orders().subscribe({
      next: (page) => { this.orders.set(page.content); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
