import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { OtpInputComponent } from '../../../shared/otp-input/otp-input.component';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, OtpInputComponent],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private timer?: ReturnType<typeof setInterval>;

  readonly stage = signal<'details' | 'otp'>('details');
  readonly mobile = signal('');
  readonly maskedMobile = signal('');
  readonly otp = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly countdown = signal(0);
  readonly devMode = signal(false);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9][0-9]{9}$/)]],
    email: ['', [Validators.email]],
  });

  sendOtp(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.busy.set(true);
    this.error.set(null);
    const value = this.form.getRawValue();
    this.auth.sendRegisterOtp({
      mobile: value.mobile,
      fullName: value.fullName,
      email: value.email || undefined,
    }).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.mobile.set(value.mobile);
        this.maskedMobile.set(result.mobile);
        this.devMode.set(result.devMode);
        this.stage.set('otp');
        this.notice.set(this.devMode()
          ? 'Development mode: no SMS was sent. Check the local OTP file.'
          : 'OTP sent to your mobile number' + (result.emailSent ? ' and email address.' : '.'));
        this.startCountdown(result.resendAfterSeconds);
      },
      error: (error: unknown) => {
        this.error.set(this.message(error, 'Could not send OTP'));
        this.busy.set(false);
      },
    });
  }

  verify(): void {
    if (this.otp().length !== 6) { this.error.set('Enter the 6-digit OTP.'); return; }
    this.busy.set(true);
    this.error.set(null);
    this.auth.verifyRegisterOtp({ mobile: this.mobile(), otp: this.otp() }).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (error: unknown) => {
        this.error.set(this.message(error, 'OTP verification failed'));
        this.busy.set(false);
      },
    });
  }

  resend(): void {
    if (this.countdown() > 0) return;
    this.busy.set(true);
    this.auth.resendOtp(this.mobile(), 'REGISTER').subscribe({
      next: (result) => {
        this.busy.set(false);
        this.otp.set('');
        this.devMode.set(result.devMode);
        this.notice.set(this.devMode()
          ? 'Development mode: no SMS was sent. Check the local OTP file.'
          : 'A fresh OTP has been sent.');
        this.startCountdown(result.resendAfterSeconds);
      },
      error: (error: unknown) => {
        this.error.set(this.message(error, 'Could not resend OTP'));
        this.busy.set(false);
      },
    });
  }

  back(): void {
    this.stage.set('details');
    this.otp.set('');
    this.error.set(null);
    this.notice.set(null);
    this.stopTimer();
  }

  private startCountdown(seconds: number): void {
    this.stopTimer();
    this.countdown.set(seconds);
    this.timer = setInterval(() => {
      const next = this.countdown() - 1;
      this.countdown.set(Math.max(next, 0));
      if (next <= 0) this.stopTimer();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timer) { clearInterval(this.timer); this.timer = undefined; }
  }

  ngOnDestroy(): void { this.stopTimer(); }

  private message(error: unknown, fallback: string): string {
    return (error as { error?: { message?: string } })?.error?.message ?? fallback;
  }
}
