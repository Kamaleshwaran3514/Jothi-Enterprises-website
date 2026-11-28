import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ShoppingService } from '../../core/services/shopping.service';
import { Address } from '../../core/models/shopping.model';
import { forkJoin } from 'rxjs';
import { isIndianMobile, normalizeIndianPhone } from '../../core/utils/phone';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly shopping = inject(ShoppingService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private addressId: number | null = null;

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal(false);
  readonly toast = signal(false);
  readonly avatarUrl = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    phone: ['', [(control: AbstractControl) => !String(control.value ?? '').trim() || isIndianMobile(String(control.value)) ? null : { mobile: true }]],
    line1: ['', [Validators.maxLength(255)]],
    city: ['', [Validators.maxLength(100)]],
    state: ['', [Validators.maxLength(100)]],
    postalCode: ['', [Validators.pattern(/^$|^[0-9]{6}$/)]],
  });

  ngOnInit(): void {
    forkJoin({
      profile: this.auth.me(),
      addresses: this.shopping.addresses(),
    }).subscribe({
      next: ({ profile, addresses }) => {
        const address = addresses.find((a) => a.defaultAddress) ?? addresses[0];
        this.addressId = address?.id ?? null;
        this.avatarUrl.set(profile.avatarUrl ?? null);
        this.form.patchValue({
          fullName: profile.fullName,
          phone: profile.phone ?? '',
          line1: address?.line1 ?? '',
          city: address?.city ?? '',
          state: address?.state ?? '',
          postalCode: address?.postalCode ?? '',
        });
        this.loading.set(false);
      },
      error: () => {
        this.auth.logout();
        void this.router.navigate(['/login']);
      },
    });
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.error.set(null);
    this.success.set(false);
    const raw = this.form.getRawValue();
    const value = { ...raw, phone: normalizeIndianPhone(raw.phone) };
    const hasAddress = !!(value.line1.trim() && value.city.trim() && value.state.trim() && value.postalCode.trim());

    this.auth.updateProfile({ fullName: value.fullName, phone: value.phone, avatarUrl: this.avatarUrl() }).subscribe({
      next: () => {
        if (!hasAddress) { this.finish(true); return; }
        const addressRequest = {
          label: 'Home',
          recipientName: value.fullName,
          phone: value.phone || this.auth.user()?.mobile || '',
          line1: value.line1,
          line2: '',
          landmark: '',
          city: value.city,
          state: value.state,
          postalCode: value.postalCode,
          country: 'IN',
          defaultAddress: true,
        };
        const address$ = this.addressId
          ? this.shopping.updateAddress(this.addressId, addressRequest)
          : this.shopping.addAddress(addressRequest);
        address$.subscribe({
          next: (address) => { this.addressId = (address as Address).id; this.finish(true); },
          error: (error: unknown) => this.finish(false, error),
        });
      },
      error: (error: unknown) => this.finish(false, error),
    });
  }

  async onAvatarSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      this.avatarUrl.set(await this.resizeImage(file, 512));
      this.error.set(null);
    } catch {
      this.error.set('Could not read that image. Try a JPG or PNG file.');
    }
  }

  private resizeImage(file: File, max: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const scale = Math.min(1, max / Math.max(image.width, image.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext('2d');
          if (!context) { reject(new Error('Canvas unavailable')); return; }
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        image.onerror = () => reject(new Error('Invalid image'));
        image.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error('Read failed'));
      reader.readAsDataURL(file);
    });
  }

  private finish(ok: boolean, error?: unknown): void {
    this.saving.set(false);
    if (ok) {
      this.success.set(true);
      this.toast.set(true);
      setTimeout(() => this.toast.set(false), 3500);
      return;
    }
    this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Could not save profile');
  }
}
