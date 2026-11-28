import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FirebaseAuthService } from '../../../core/services/firebase-auth.service';

@Component({
  selector: 'app-firebase-login',
  imports: [RouterLink],
  templateUrl: './firebase-login.component.html',
  styleUrl: './firebase-login.component.scss',
})
export class FirebaseLoginComponent implements OnInit, OnDestroy {
  private readonly firebase = inject(FirebaseAuthService);
  private readonly router = inject(Router);

  readonly ready = signal(false);
  readonly phone = signal('');
  readonly code = signal('');
  readonly codeSent = signal(false);

  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    this.ready.set(await this.firebase.init());
  }

  ngOnDestroy(): void {
    // The verifier widget is recreated on each request; clear stale widget state.
    document.getElementById('firebase-recaptcha')?.replaceChildren();
  }

  async google(): Promise<void> {
    this.error.set(null);
    this.message.set(null);
    try {
      await this.firebase.signInWithGoogle();
      await this.router.navigateByUrl('/');
    } catch { /* the service displays the error */ }
  }

  async sendCode(): Promise<void> {
    this.error.set(null);
    this.message.set(null);
    try {
      await this.firebase.sendPhoneCode(this.e164(this.phone()), 'firebase-recaptcha');
      this.codeSent.set(true);
      this.message.set('Enter the 6-digit code sent to your mobile number.');
    } catch { /* the service displays the error */ }
  }

  async verify(): Promise<void> {
    this.error.set(null);
    try {
      await this.firebase.verifyPhoneCode(this.code());
      await this.router.navigateByUrl('/');
    } catch { /* the service displays the error */ }
  }

  resetPhone(): void {
    this.codeSent.set(false);
    this.code.set('');
    this.phone.set('');
    this.message.set(null);
    this.error.set(null);
  }

  /** Normalises an Indian number to E.164 (+91...). */
  private e164(value: string): string {
    const digits = (value ?? '').replace(/\D/g, '');
    const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
    return '+91' + local;
  }
}
