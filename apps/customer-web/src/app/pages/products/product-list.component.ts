import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CategoryTile, Product } from '../../core/models/product.model';
import { ProductService } from '../../core/services/product.service';
import { ProductCardComponent } from '../../shared/product-card/product-card.component';

@Component({
  selector: 'app-product-list',
  imports: [ReactiveFormsModule, ProductCardComponent],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
})
export class ProductListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly products = inject(ProductService);

  readonly items = signal<Product[]>([]);
  readonly categories = signal<CategoryTile[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly total = signal(0);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly pageSize = 12;
  readonly filtersOpen = signal(false);

  readonly filters = this.fb.nonNullable.group({
    category: [''],
    q: [''],
    minPrice: [''],
    maxPrice: [''],
    sort: ['newest'],
  });

  ngOnInit(): void {
    this.products.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([]),
    });

    this.route.queryParamMap.subscribe((params) => {
      this.filters.patchValue({
        category: params.get('category') ?? '',
        q: params.get('q') ?? '',
        minPrice: params.get('minPrice') ?? '',
        maxPrice: params.get('maxPrice') ?? '',
        sort: params.get('sort') ?? 'newest',
      });
      this.page.set(Number(params.get('page') ?? 0));
      this.load();
    });
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages() }, (_, index) => index);
  }

  apply(): void {
    const queryParams = this.buildQueryParams();
    queryParams['page'] = 0;
    void this.router.navigate(['/products'], { queryParams });
  }

  clear(): void {
    this.filters.reset({ category: '', q: '', minPrice: '', maxPrice: '', sort: 'newest' });
    void this.router.navigate(['/products']);
  }

  goToPage(page: number): void {
    void this.router.navigate(['/products'], {
      queryParams: { ...this.buildQueryParams(), page },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(false);
    const values = this.filters.getRawValue();

    this.products.search({
      category: values.category || undefined,
      search: values.q || undefined,
      minPrice: values.minPrice ? Number(values.minPrice) : undefined,
      maxPrice: values.maxPrice ? Number(values.maxPrice) : undefined,
      sort: values.sort,
      page: this.page(),
      size: this.pageSize,
    }).subscribe({
      next: (result) => {
        this.items.set(result.content);
        this.total.set(result.totalElements);
        this.totalPages.set(result.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  private buildQueryParams(): Record<string, string | number> {
    const values = this.filters.getRawValue();
    const params: Record<string, string | number> = {};
    if (values.category) params['category'] = values.category;
    if (values.q) params['q'] = values.q;
    if (values.minPrice) params['minPrice'] = Number(values.minPrice);
    if (values.maxPrice) params['maxPrice'] = Number(values.maxPrice);
    if (values.sort && values.sort !== 'newest') params['sort'] = values.sort;
    return params;
  }
}
