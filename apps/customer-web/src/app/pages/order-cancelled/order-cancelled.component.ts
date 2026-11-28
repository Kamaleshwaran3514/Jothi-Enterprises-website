import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-order-cancelled',
  imports: [RouterLink],
  templateUrl: './order-cancelled.component.html',
  styleUrl: './order-cancelled.component.scss',
})
export class OrderCancelledComponent {
  private readonly route = inject(ActivatedRoute);
  readonly orderNumber = this.route.snapshot.queryParamMap.get('order') ?? '';
}
