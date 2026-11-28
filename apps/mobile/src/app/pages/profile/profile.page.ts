import { Component, Injector, OnDestroy, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { OtpInputComponent } from '../../shared/otp-input/otp-input.component';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, OtpInputComponent],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
})
export class ProfilePage implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly injector = inject(Injector);
  readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private timer?: ReturnType<typeof setInterval>;

  readonly stage = signal<'mobile' | 'otp'>('mobile');
  readonly mobile = signal('');
  readonly maskedMobile = signal('');
  readonly otp = signal('');
  readonly countdown = signal(0);
  readonly devMode = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly saving = signal(false);
  readonly saved = signal(false);

  readonly mobileForm = this.fb.nonNullable.group({
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9][0-9]{9}$/)]],
  });

  readonly profileForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phone: ['', [Validators.pattern(/^[0-9]{10}$/)]],
  });

  ngOnInit(): void {
    this.auth.me().subscribe({
      next: (profile) => {
        this.profileForm.patchValue({ fullName: profile.fullName, phone: profile.phone ?? '' });
      },
      error: () => this.auth.logout(),
    });
  }

  sendOtp(): void {
    if (this.mobileForm.invalid) { this.mobileForm.markAllAsTouched(); return; }
    this.busy.set(true);
    this.error.set(null);
    const mobile = this.mobileForm.controls.mobile.value;
    this.auth.sendLoginOtp(mobile).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.mobile.set(mobile);
        this.maskedMobile.set(result.mobile);
        this.devMode.set(result.devMode);
        this.stage.set('otp');
        this.notice.set(this.devMode()
          ? 'Development mode: no SMS was sent. Check the local OTP file.'
          : 'OTP sent to your mobile number.');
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
    this.auth.verifyLoginOtp({ mobile: this.mobile(), otp: this.otp() }).subscribe({
      next: () => {
        this.busy.set(false);
        this.stage.set('mobile');
        this.otp.set('');
        this.notice.set('Signed in successfully.');
      },
      error: (error: unknown) => {
        this.error.set(this.message(error, 'OTP verification failed'));
        this.busy.set(false);
      },
    });
  }

  resend(): void {
    if (this.countdown() > 0) return;
    this.busy.set(true);
    this.auth.resendOtp(this.mobile(), 'LOGIN').subscribe({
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

  saveProfile(): void {
    if (this.profileForm.invalid) { this.profileForm.markAllAsTouched(); return; }
    this.saving.set(true);
    this.saved.set(false);
    this.auth.updateProfile(this.profileForm.getRawValue()).subscribe({
      next: () => { this.saving.set(false); this.saved.set(true); },
      error: (error: unknown) => {
        this.error.set(this.message(error, 'Could not update profile'));
        this.saving.set(false);
      },
    });
  }

  logout(): void {
    void (async () => {
      const { FirebaseAuthService } = await import('../../core/services/firebase-auth.service');
      await this.injector.get(FirebaseAuthService).signOut();
      this.auth.logout();
      await this.router.navigate(['/login']);
    })();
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
