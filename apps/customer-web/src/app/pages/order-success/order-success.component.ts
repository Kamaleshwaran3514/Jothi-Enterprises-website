import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-order-success',
  imports: [RouterLink],
  templateUrl: './order-success.component.html',
  styleUrl: './order-success.component.scss',
})
export class OrderSuccessComponent {
  private readonly route = inject(ActivatedRoute);
  readonly orderNumber = this.route.snapshot.queryParamMap.get('order') ?? '';
  readonly payment = this.route.snapshot.queryParamMap.get('payment') ?? 'cod';
}
