import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminCoupon } from '../../core/models/admin.model';
import { AdminApiService } from '../../core/services/admin-api.service';

@Component({
  selector: 'app-admin-coupons',
  imports: [ReactiveFormsModule],
  templateUrl: './coupons.component.html',
  styleUrl: './coupons.component.scss',
})
export class AdminCouponsComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);

  readonly coupons = signal<AdminCoupon[]>([]);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal(true);
  readonly editingId = signal<number | null>(null);

  readonly activeCount = computed(() => this.coupons().filter((c) => c.active).length);
  readonly inactiveCount = computed(() => this.coupons().filter((c) => !c.active).length);
  readonly totalUsed = computed(() => this.coupons().reduce((sum, c) => sum + c.usedCount, 0));

  readonly form = this.fb.nonNullable.group({
    code: ['', Validators.required],
    description: [''],
    discountType: ['PERCENTAGE', Validators.required],
    discountValue: [10, Validators.required],
    minOrderAmount: [0],
    maxDiscount: [''],
    usageLimit: [''],
    active: [true],
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.api.coupons().subscribe({
      next: (coupons) => { this.coupons.set(coupons); this.loading.set(false); },
      error: () => { this.error.set('Could not load coupons'); this.loading.set(false); },
    });
  }

  usagePercent(coupon: AdminCoupon): number {
    return coupon.usageLimit ? Math.min(100, Math.round((coupon.usedCount / coupon.usageLimit) * 100)) : 0;
  }

  edit(coupon: AdminCoupon): void {
    this.editingId.set(coupon.id);
    this.message.set(null);
    this.error.set(null);
    this.form.patchValue({
      code: coupon.code,
      description: coupon.description ?? '',
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderAmount: coupon.minOrderAmount,
      maxDiscount: coupon.maxDiscount == null ? '' : String(coupon.maxDiscount),
      usageLimit: coupon.usageLimit == null ? '' : String(coupon.usageLimit),
      active: coupon.active,
    });
  }

  cancel(): void {
    this.editingId.set(null);
    this.error.set(null);
    this.form.reset({ code: '', description: '', discountType: 'PERCENTAGE', discountValue: 10,
      minOrderAmount: 0, maxDiscount: '', usageLimit: '', active: true });
  }

  remove(coupon: AdminCoupon): void {
    if (!confirm(`Delete coupon ${coupon.code}?`)) return;
    this.api.deleteCoupon(coupon.id).subscribe({
      next: () => { this.message.set('Coupon deleted'); this.error.set(null); this.load(); },
      error: (error: unknown) => {
        this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Delete failed');
        this.message.set(null);
      },
    });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const value = this.form.getRawValue();
    const request = {
      code: value.code,
      description: value.description,
      discountType: value.discountType,
      discountValue: Number(value.discountValue),
      minOrderAmount: Number(value.minOrderAmount),
      maxDiscount: value.maxDiscount ? Number(value.maxDiscount) : null,
      usageLimit: value.usageLimit ? Number(value.usageLimit) : null,
      active: value.active,
    };
    const action = this.editingId()
      ? this.api.updateCoupon(this.editingId()!, request)
      : this.api.createCoupon(request);
    action.subscribe({
      next: () => {
        this.message.set(this.editingId() ? 'Coupon updated.' : 'Coupon created.');
        this.error.set(null);
        this.cancel();
        this.load();
      },
      error: (error: unknown) => {
        this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Action failed');
        this.message.set(null);
      },
    });
  }
}
