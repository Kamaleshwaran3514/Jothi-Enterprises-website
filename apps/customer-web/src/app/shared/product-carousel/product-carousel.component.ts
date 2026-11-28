import { Component, computed, input, signal } from '@angular/core';
import { Product } from '../../core/models/product.model';
import { ProductCardComponent } from '../product-card/product-card.component';

@Component({
  selector: 'app-product-carousel',
  imports: [ProductCardComponent],
  templateUrl: './product-carousel.component.html',
  styleUrl: './product-carousel.component.scss',
})
export class ProductCarouselComponent {
  readonly products = input.required<Product[]>();
  readonly paused = signal(false);
  readonly durationSeconds = computed(() => `${Math.max(30, this.products().length * 3)}s`);
}
