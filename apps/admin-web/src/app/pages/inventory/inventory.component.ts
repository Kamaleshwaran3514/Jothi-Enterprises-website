import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AdminInventory } from '../../core/models/admin.model';

@Component({
  selector: 'app-admin-inventory',
  templateUrl: './inventory.component.html',
  styleUrl: './inventory.component.scss',
})
export class InventoryComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  readonly items = signal<AdminInventory[]>([]);
  readonly loading = signal(true);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly showAdjust = signal(false);
  readonly search = signal('');
  readonly lowStockOnly = signal(false);

  readonly lowStockCount = computed(() => this.items().filter((item) => item.lowStock).length);
  readonly totalAvailable = computed(() => this.items().reduce((sum, item) => sum + item.available, 0));
  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.items().filter((item) => {
      if (this.lowStockOnly() && !item.lowStock) return false;
      if (!term) return true;
      return (
        item.productName.toLowerCase().includes(term) ||
        item.variantName.toLowerCase().includes(term) ||
        item.sku.toLowerCase().includes(term)
      );
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.inventory().subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load inventory');
        this.loading.set(false);
      },
    });
  }

  adjust(variantId: number, delta: number, notes: string): void {
    if (!variantId || !delta) {
      this.error.set('Enter a variant ID and a non-zero change');
      return;
    }
    this.message.set(null);
    this.error.set(null);
    this.api.adjustStock(variantId, delta, notes).subscribe({
      next: () => {
        this.message.set('Stock updated');
        this.showAdjust.set(false);
        this.load();
      },
      error: (error: unknown) =>
        this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Adjustment failed'),
    });
  }
}
