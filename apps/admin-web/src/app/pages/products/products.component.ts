import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminCategory, AdminProduct, ProductRequest } from '../../core/models/admin.model';
import { AdminApiService } from '../../core/services/admin-api.service';

@Component({
  selector: 'app-admin-products',
  imports: [ReactiveFormsModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss',
})
export class AdminProductsComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);

  readonly products = signal<AdminProduct[]>([]);
  readonly categories = signal<AdminCategory[]>([]);
  readonly loading = signal(true);
  readonly editingId = signal<number | null>(null);
  readonly message = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly page = signal(0);
  readonly totalPages = signal(0);

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    slug: ['', Validators.required],
    categoryId: [''],
    shortDescription: [''],
    description: [''],
    brand: ['Jothi Enterprises'],
    price: [0, [Validators.required, Validators.min(0.01)]],
    compareAtPrice: [''],
    imageUrl: ['/brand/logo-mark.svg'],
    featured: [false],
    newArrival: [false],
    active: [true],
  });

  ngOnInit(): void {
    this.load();
    this.api.categories().subscribe((categories) => this.categories.set(categories));
  }

  load(): void {
    this.loading.set(true);
    this.api.products(this.page()).subscribe({
      next: (page) => {
        this.products.set(page.content);
        this.totalPages.set(page.totalPages);
        this.loading.set(false);
      },
      error: () => { this.message.set('Could not load products'); this.loading.set(false); },
    });
  }

  nextPage(delta: number): void {
    const target = this.page() + delta;
    if (target < 0 || target >= this.totalPages()) return;
    this.page.set(target);
    this.load();
  }

  openNew(): void {
    this.editingId.set(null);
    this.form.reset({
      name: '', slug: '', categoryId: '', shortDescription: '', description: '',
      brand: 'Jothi Enterprises', price: 0, compareAtPrice: '', imageUrl: '/brand/logo-mark.svg',
      featured: false, newArrival: false, active: true,
    });
    this.showForm.set(true);
    this.message.set(null);
  }

  edit(product: AdminProduct): void {
    this.editingId.set(product.id);
    this.showForm.set(true);
    this.message.set(null);
    // Load full product data so editing never overwrites descriptions or category with empty values.
    this.api.productDetail(product.slug).subscribe((detail) => {
      const category = this.categories().find((c) => c.slug === detail.categorySlug);
      this.form.patchValue({
        name: detail.name,
        slug: detail.slug,
        categoryId: category ? String(category.id) : '',
        shortDescription: detail.shortDescription ?? '',
        description: detail.description ?? '',
        brand: detail.brand ?? 'Jothi Enterprises',
        price: detail.price,
        compareAtPrice: detail.compareAtPrice == null ? '' : String(detail.compareAtPrice),
        imageUrl: detail.imageUrl ?? '/brand/logo-mark.svg',
        featured: detail.featured,
        newArrival: detail.newArrival,
        active: product.active,
      });
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const request: ProductRequest = {
      name: value.name,
      slug: value.slug,
      categoryId: value.categoryId ? Number(value.categoryId) : null,
      shortDescription: value.shortDescription,
      description: value.description,
      brand: value.brand,
      price: Number(value.price),
      compareAtPrice: value.compareAtPrice ? Number(value.compareAtPrice) : null,
      imageUrl: value.imageUrl,
      featured: value.featured,
      newArrival: value.newArrival,
      active: value.active,
    };
    const id = this.editingId();
    const operation = id ? this.api.updateProduct(id, request) : this.api.createProduct(request);
    operation.subscribe({
      next: () => {
        this.message.set(id ? 'Product updated.' : 'Product created.');
        this.showForm.set(false);
        this.load();
      },
      error: (error: unknown) => this.message.set(this.errorMessage(error)),
    });
  }

  adjust(product: AdminProduct, delta: number): void {
    if (!product.variantId) {
      this.message.set('This product has no stock variant.');
      return;
    }
    this.api.adjustStock(product.variantId, delta).subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.message.set(this.errorMessage(error)),
    });
  }

  remove(product: AdminProduct): void {
    if (!confirm(`Delete ${product.name}?`)) return;
    this.api.deleteProduct(product.id).subscribe({
      next: () => { this.message.set('Product deleted.'); this.load(); },
      error: (error: unknown) => this.message.set(this.errorMessage(error)),
    });
  }

  closeForm(): void {
    this.showForm.set(false);
  }

  max(a: number, b: number): number {
    return Math.max(a, b);
  }

  private errorMessage(error: unknown): string {
    return (error as { error?: { message?: string } })?.error?.message ?? 'Action failed';
  }
}
