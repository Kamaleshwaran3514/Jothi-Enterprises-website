import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthResponse } from '../models/api.model';
import { AuthService } from './auth.service';

interface GoogleConfig { enabled: boolean; clientId: string }
interface GoogleCredentialResponse { credential?: string; error?: string }
interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  ux_mode?: 'popup' | 'redirect';
}
interface GoogleId {
  initialize(config: GoogleIdConfiguration): void;
  prompt(onNotification?: (notification: { isNotDisplayed: () => boolean; isSkippedMoment: () => boolean }) => void): void;
}
interface GoogleNamespace { accounts: { id: GoogleId } }

/** Google Sign-In without Firebase: the Worker verifies the ID token and issues the Jothi session. */
@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  private config?: GoogleConfig;

  async init(): Promise<boolean> {
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<GoogleConfig>>(`${environment.apiBaseUrl}/config/google`));
      this.config = response.data;
      if (!response.data.enabled || !response.data.clientId) return false;
      await this.loadScript();
      return true;
    } catch {
      return false;
    }
  }

  async renderButton(elementId: string): Promise<void> {
    if (!this.config?.clientId) throw new Error('Google sign-in is not configured on this server');
    await this.loadScript();
    const element = document.getElementById(elementId);
    if (!element) return;
    const google = (window as unknown as { google: GoogleNamespace & { accounts: { id: GoogleId & { renderButton: (el: HTMLElement, options: Record<string, unknown>) => void } } } }).google;
    google.accounts.id.initialize({
      client_id: this.config.clientId,
      callback: (response) => {
        if (response.credential) void this.completeSignIn(response.credential);
        else this.error.set(response.error || 'Google sign-in failed');
      },
    });
    google.accounts.id.renderButton(element, { theme: 'outline', size: 'large', width: 260, shape: 'pill' });
  }

  private async completeSignIn(credential: string): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const response = await firstValueFrom(this.http.post<ApiResponse<AuthResponse>>(
        `${environment.apiBaseUrl}/auth/google/verify`, { idToken: credential }));
      this.authService.persist(response.data);
      await firstValueFrom(this.authService.me());
      await this.router.navigateByUrl('/');
    } catch (error: unknown) {
      this.error.set((error as { message?: string })?.message ?? 'Google sign-in failed');
    } finally {
      this.busy.set(false);
    }
  }

  async signOut(): Promise<void> {
    this.authService.logout();
  }

  private loadScript(): Promise<void> {
    if ((window as unknown as { google?: GoogleNamespace }).google) return Promise.resolve();
    if (document.getElementById('google-gis-script')) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.id = 'google-gis-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load Google sign-in'));
      document.head.appendChild(script);
    });
  }
}
