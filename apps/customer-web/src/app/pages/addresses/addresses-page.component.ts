import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ADDRESS_LABELS, INDIAN_CITIES, INDIAN_STATES } from '../../core/data/indian-locations';
import { Address } from '../../core/models/shopping.model';
import { ShoppingService } from '../../core/services/shopping.service';
import { ReturnUrlService } from '../../core/services/return-url.service';
import { isIndianMobile, normalizeIndianPhone } from '../../core/utils/phone';
import { AutocompleteComponent } from '../../shared/autocomplete/autocomplete.component';

@Component({
  selector: 'app-addresses-page',
  imports: [ReactiveFormsModule, AutocompleteComponent],
  templateUrl: './addresses-page.component.html',
  styleUrl: './addresses-page.component.scss',
})
export class AddressesPageComponent implements OnInit {
  private readonly shopping = inject(ShoppingService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly returnService = inject(ReturnUrlService);
  readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

  readonly cities = INDIAN_CITIES;
  readonly states = INDIAN_STATES;
  readonly labels = ADDRESS_LABELS;

  readonly addresses = signal<Address[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    label: ['Home'],
    recipientName: ['', [Validators.required, Validators.maxLength(120)]],
    phone: ['', [Validators.required, (control: AbstractControl) => isIndianMobile(String(control.value ?? '')) ? null : { mobile: true }]],
    line1: ['', [Validators.required]],
    line2: [''],
    landmark: [''],
    city: ['', [Validators.required]],
    state: ['', [Validators.required]],
    postalCode: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
    country: ['IN'],
    defaultAddress: [false],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.shopping.addresses().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  edit(address: Address): void {
    this.editingId.set(address.id);
    this.error.set(null);
    this.form.patchValue({
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2 ?? '',
      landmark: address.landmark ?? '',
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
      defaultAddress: address.defaultAddress,
    });
  }

  cancel(): void {
    this.editingId.set(null);
    this.form.reset({ label: 'Home', country: 'IN', defaultAddress: false });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const request = { ...this.form.getRawValue(), phone: normalizeIndianPhone(this.form.controls.phone.value) };
    const editing = this.editingId();

    const operation = editing
      ? this.shopping.updateAddress(editing, request)
      : this.shopping.addAddress(request);

    operation.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.cancel();
        this.load();
        const target = this.returnService.resolve(this.returnUrl);
        void this.router.navigate([target], {
          queryParams: target === '/checkout' && saved?.id ? { addressId: saved.id } : {},
        });
      },
      error: (error: unknown) => {
        this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Could not save address');
        this.saving.set(false);
      },
    });
  }

  remove(id: number): void {
    this.shopping.deleteAddress(id).subscribe(() => this.load());
  }
}
