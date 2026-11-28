import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { OtpInputComponent } from '../../../shared/otp-input/otp-input.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, OtpInputComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private timer?: ReturnType<typeof setInterval>;

  readonly stage = signal<'mobile' | 'otp'>('mobile');
  readonly channel = signal<'mobile' | 'email'>('mobile');
  readonly mobile = signal('');
  readonly email = signal('');
  readonly destination = signal('');
  readonly otp = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly countdown = signal(0);
  readonly devMode = signal(false);
  readonly emailSent = signal(false);

  readonly form = this.fb.nonNullable.group({
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9][0-9]{9}$/)]],
    email: ['', [Validators.required, Validators.email]],
  });

  selectChannel(channel: 'mobile' | 'email'): void {
    this.channel.set(channel);
    this.stage.set('mobile');
    this.otp.set('');
    this.error.set(null);
    this.notice.set(null);
    this.stopTimer();
  }

  sendOtp(): void {
    const isEmail = this.channel() === 'email';
    const control = isEmail ? this.form.controls.email : this.form.controls.mobile;
    if (control.invalid) { control.markAsTouched(); return; }
    this.busy.set(true);
    this.error.set(null);

    const value = control.value;
    const request = isEmail ? this.auth.sendEmailLoginOtp(value) : this.auth.sendLoginOtp(value);
    request.subscribe({
      next: (result) => this.onSent(result, value),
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
    const request = this.channel() === 'email'
      ? this.auth.verifyEmailLoginOtp(this.email(), this.otp())
      : this.auth.verifyLoginOtp({ mobile: this.mobile(), otp: this.otp() });
    request.subscribe({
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
    const request = this.channel() === 'email'
      ? this.auth.resendEmailOtp(this.email())
      : this.auth.resendOtp(this.mobile(), 'LOGIN');
    request.subscribe({
      next: (result) => {
        this.busy.set(false);
        this.otp.set('');
        this.applyResult(result);
      },
      error: (error: unknown) => {
        this.error.set(this.message(error, 'Could not resend OTP'));
        this.busy.set(false);
      },
    });
  }

  private onSent(result: { mobile: string; devMode: boolean; emailSent: boolean; resendAfterSeconds: number },
                 value: string): void {
    this.busy.set(false);
    if (this.channel() === 'email') this.email.set(value); else this.mobile.set(value);
    this.destination.set(result.mobile);
    this.stage.set('otp');
    this.applyResult(result);
  }

  private applyResult(result: { devMode: boolean; emailSent: boolean; resendAfterSeconds: number }): void {
    this.devMode.set(result.devMode);
    this.emailSent.set(result.emailSent);
    const channels = result.emailSent ? 'SMS and email' : 'SMS';
    this.notice.set(result.devMode
      ? `Development mode: no message was sent. OTP written locally. Configured channels: ${channels}.`
      : `OTP sent via ${channels}.`);
    this.startCountdown(result.resendAfterSeconds);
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
