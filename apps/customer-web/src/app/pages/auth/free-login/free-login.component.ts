import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { TotpEnrollResponse } from '../../../core/models/api.model';
import { OtpInputComponent } from '../../../shared/otp-input/otp-input.component';

@Component({
  selector: 'app-free-login',
  imports: [ReactiveFormsModule, RouterLink, OtpInputComponent],
  templateUrl: './free-login.component.html',
  styleUrl: './free-login.component.scss',
})
export class FreeLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly mode = signal<'enroll' | 'totp-login' | 'magic'>('enroll');
  readonly enrollment = signal<TotpEnrollResponse | null>(null);
  readonly code = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly enrollForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', [Validators.pattern(/^[0-9]{10}$/)]],
  });

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly magicForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  setMode(mode: 'enroll' | 'totp-login' | 'magic'): void {
    this.mode.set(mode);
    this.error.set(null);
    this.success.set(null);
  }

  startEnrollment(): void {
    if (this.enrollForm.invalid) { this.enrollForm.markAllAsTouched(); return; }
    this.busy.set(true);
    this.error.set(null);
    const value = this.enrollForm.getRawValue();
    this.auth.totpEnrollStart({
      fullName: value.fullName,
      email: value.email,
      mobile: value.mobile || undefined,
    }).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.enrollment.set(result);
        this.success.set('Add the secret below to Google Authenticator or Authy, then enter a 6-digit code.');
      },
      error: (error: unknown) => {
        this.error.set(this.message(error, 'Could not start enrollment'));
        this.busy.set(false);
      },
    });
  }

  confirmEnrollment(): void {
    const enrollment = this.enrollment();
    if (!enrollment || this.code().length !== 6) return;
    this.busy.set(true);
    this.error.set(null);
    this.auth.totpEnrollVerify(enrollment.email, this.code()).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (error: unknown) => {
        this.error.set(this.message(error, 'Invalid authenticator code'));
        this.busy.set(false);
      },
    });
  }

  totpLogin(): void {
    if (this.loginForm.invalid || this.code().length !== 6) {
      this.loginForm.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.auth.totpLoginVerify(this.loginForm.controls.email.value, this.code()).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (error: unknown) => {
        this.error.set(this.message(error, 'Sign in failed'));
        this.busy.set(false);
      },
    });
  }

  sendMagicLink(): void {
    if (this.magicForm.invalid) { this.magicForm.markAllAsTouched(); return; }
    this.busy.set(true);
    this.error.set(null);
    this.auth.sendMagicLink(this.magicForm.controls.email.value).subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set('Sign-in link sent. Open it from your email to finish signing in.');
      },
      error: (error: unknown) => {
        this.error.set(this.message(error, 'Could not send sign-in link'));
        this.busy.set(false);
      },
    });
  }

  private message(error: unknown, fallback: string): string {
    return (error as { error?: { message?: string } })?.error?.message ?? fallback;
  }
}
