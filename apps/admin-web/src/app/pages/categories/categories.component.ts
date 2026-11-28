import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AdminCategory, CategoryRequest } from '../../core/models/admin.model';

@Component({
  selector: 'app-admin-categories',
  imports: [ReactiveFormsModule],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss',
})
export class CategoriesComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);

  readonly items = signal<AdminCategory[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly editingId = signal<number | null>(null);
  readonly showForm = signal(false);
  readonly search = signal('');

  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.items();
    return this.items().filter(
      (category) => category.name.toLowerCase().includes(term) || category.slug.toLowerCase().includes(term),
    );
  });

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    slug: ['', Validators.required],
    description: [''],
    imageUrl: [''],
    sortOrder: [0],
    active: [true],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.categories().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load categories');
        this.loading.set(false);
      },
    });
  }

  openNew(): void {
    this.reset();
    this.message.set(null);
    this.error.set(null);
    this.showForm.set(true);
  }

  edit(category: AdminCategory): void {
    this.editingId.set(category.id);
    this.form.patchValue({
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
      imageUrl: category.imageUrl ?? '',
      sortOrder: 0,
      active: true,
    });
    this.message.set(null);
    this.error.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.reset();
    this.showForm.set(false);
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.message.set(null);
    this.error.set(null);
    const request: CategoryRequest = this.form.getRawValue();
    const action = this.editingId()
      ? this.api.updateCategory(this.editingId()!, request)
      : this.api.createCategory(request);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        this.message.set('Category saved');
        this.closeForm();
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Save failed');
      },
    });
  }

  remove(category: AdminCategory): void {
    if (!confirm(`Delete category "${category.name}"? Products in it will remain but may become hard to find.`)) return;
    this.message.set(null);
    this.error.set(null);
    this.api.deleteCategory(category.id).subscribe({
      next: () => {
        this.message.set('Category deleted');
        this.load();
      },
      error: () => this.error.set('Could not delete category'),
    });
  }

  private reset(): void {
    this.editingId.set(null);
    this.form.reset({ name: '', slug: '', description: '', imageUrl: '', sortOrder: 0, active: true });
  }
}
