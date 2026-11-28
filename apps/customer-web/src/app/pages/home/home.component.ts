import { Component, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { CategoryTile, Product } from '../../core/models/product.model';
import { ProductCardComponent } from '../../shared/product-card/product-card.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private readonly products = inject(ProductService);

  readonly featured = signal<Product[]>([]);
  readonly bestSellers = signal<Product[]>([]);
  readonly newArrivals = signal<Product[]>([]);
  readonly categories = signal<CategoryTile[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly whatsappUrl = `https://wa.me/${environment.whatsappNumber}`;

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);

    forkJoin({
      featured: this.products.getFeatured(),
      bestSellers: this.products.getBestSellers(),
      newArrivals: this.products.getNewArrivals(),
      categories: this.products.getCategories(),
    }).subscribe({
      next: (result) => {
        this.featured.set(result.featured);
        this.bestSellers.set(result.bestSellers);
        this.newArrivals.set(result.newArrivals);
        this.categories.set(result.categories);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
