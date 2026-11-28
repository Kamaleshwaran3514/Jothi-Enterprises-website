import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminAccount, CreateAdminRequest } from '../../core/models/admin.model';
import { AdminApiService } from '../../core/services/admin-api.service';

@Component({
  selector: 'app-admins',
  imports: [ReactiveFormsModule],
  templateUrl: './admins.component.html',
  styleUrl: './admins.component.scss',
})
export class AdminsComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly fb = inject(FormBuilder);

  readonly accounts = signal<AdminAccount[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly showForm = signal(false);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{10,16}$/)]],
    superAdmin: [false],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.admins(this.page()).subscribe({
      next: (page) => {
        this.accounts.set(page.content);
        this.totalPages.set(page.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load administrator accounts');
        this.loading.set(false);
      },
    });
  }

  openForm(): void {
    this.form.reset({ fullName: '', email: '', mobile: '', superAdmin: false });
    this.message.set(null);
    this.error.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.form.reset({ fullName: '', email: '', mobile: '', superAdmin: false });
  }

  create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.message.set(null);
    this.error.set(null);
    const request: CreateAdminRequest = this.form.getRawValue();
    this.api.createAdmin(request).subscribe({
      next: (account) => {
        this.saving.set(false);
        this.message.set(`${account.fullName} is now an administrator. They can sign in with OTP or their verified Google email.`);
        this.closeForm();
        this.page.set(0);
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set((error as { error?: { message?: string } })?.error?.message ?? 'Could not create administrator');
      },
    });
  }

  nextPage(delta: number): void {
    const target = this.page() + delta;
    if (target < 0 || target >= this.totalPages()) return;
    this.page.set(target);
    this.load();
  }

  roleLabel(account: AdminAccount): string {
    return account.roles.includes('ROLE_SUPER_ADMIN') ? 'Super admin' : 'Admin';
  }

  fieldError(name: 'fullName' | 'email' | 'mobile'): string | null {
    const control = this.form.controls[name];
    if (!control.touched || !control.invalid) return null;
    if (name === 'email') return 'Enter a valid email address.';
    if (name === 'mobile') return 'Enter a valid 10-digit Indian mobile number.';
    return 'Full name is required.';
  }
}
