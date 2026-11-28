import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CategoryTile, Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';

@Component({
  selector: 'app-shop',
  imports: [RouterLink],
  templateUrl: './shop.page.html',
  styleUrl: './shop.page.scss',
})
export class ShopPage implements OnInit {
  private readonly products = inject(ProductService);
  private readonly route = inject(ActivatedRoute);

  readonly items = signal<Product[]>([]);
  readonly categories = signal<CategoryTile[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly category = signal('');
  readonly search = signal('');

  ngOnInit(): void {
    this.products.getCategories().subscribe((categories) => this.categories.set(categories));
    this.route.queryParamMap.subscribe((params) => {
      this.category.set(params.get('category') ?? '');
      this.page.set(0);
      this.load();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.products.search({
      category: this.category() || undefined,
      search: this.search() || undefined,
      page: this.page(),
      size: 12,
    }).subscribe({
      next: (result) => {
        this.items.set(result.content);
        this.totalPages.set(result.totalPages);
        this.loading.set(false);
      },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  onSearch(value: string): void {
    this.search.set(value.trim());
    this.page.set(0);
    this.load();
  }

  setCategory(slug: string): void {
    this.category.set(slug);
    this.page.set(0);
    this.load();
  }

  nextPage(): void {
    if (this.page() < this.totalPages() - 1) {
      this.page.update((value) => value + 1);
      this.load();
    }
  }

  previousPage(): void {
    if (this.page() > 0) {
      this.page.update((value) => value - 1);
      this.load();
    }
  }
}
