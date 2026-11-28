import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { initializeApp, getApps } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  browserLocalPersistence,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithCredential,
  signOut,
} from 'firebase/auth';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { AuthResponse } from '../models/admin-auth.model';
import { AdminAuthService } from './admin-auth.service';

export interface FirebaseConfig {
  enabled: boolean;
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket: string;
  messagingSenderId: string;
  googleClientId: string;
}

interface GoogleTokenResponse {
  access_token?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken(): void;
}

interface GoogleAccounts {
  accounts: {
    oauth2: {
      initTokenClient(options: {
        client_id: string;
        scope: string;
        callback: (response: GoogleTokenResponse) => void;
        error_callback: (error: { type?: string }) => void;
      }): GoogleTokenClient;
    };
  };
}

/** Firebase is an identity provider only; the backend always verifies the ID token and issues our JWT. */
@Injectable({ providedIn: 'root' })
export class FirebaseAuthService {
  private readonly http = inject(HttpClient);
  private readonly adminAuth = inject(AdminAuthService);
  private auth?: Auth;
  private config?: FirebaseConfig;
  private restored = false;

  readonly available = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  async init(): Promise<boolean> {
    if (this.auth) return true;
    try {
      const response = await firstValueFrom(
        this.http.get<ApiResponse<FirebaseConfig>>(`${environment.apiBaseUrl}/config/firebase`));
      const config = response.data;
      this.config = config;
      if (!config.enabled || !config.apiKey || !config.projectId || !config.appId) {
        this.available.set(false);
        return false;
      }
      // Use a dedicated named app so we never inherit a stale default app with old settings.
      const app = getApps().find((candidate) => candidate.name === 'jothi-firebase') ?? initializeApp({
        apiKey: config.apiKey,
        authDomain: config.authDomain,
        projectId: config.projectId,
        appId: config.appId,
        storageBucket: config.storageBucket || undefined,
        messagingSenderId: config.messagingSenderId || undefined,
      }, 'jothi-firebase');
      this.auth = getAuth(app);
      // Keeps the Firebase identity across browser restarts ("save login").
      await setPersistence(this.auth, browserLocalPersistence);
      this.available.set(true);
      return true;
    } catch {
      this.available.set(false);
      return false;
    }
  }

  /**
   * Uses Google Identity Services directly, then exchanges the Google credential with Firebase.
   * This avoids Firebase's popup/redirect helper, which fails in embedded browsers that partition
   * sessionStorage ("Unable to process request due to missing initial state").
   */
  async signInWithGoogle(): Promise<void> {
    const auth = await this.requireAuth();
    const clientId = this.config?.googleClientId;
    if (!clientId) {
      throw new Error('Google client ID is not configured on this server');
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.loadGoogleScript();
      const google = (window as unknown as { google: GoogleAccounts }).google;
      const accessToken = await new Promise<string>((resolve, reject) => {
        const client = google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          callback: (response) => response.access_token
            ? resolve(response.access_token)
            : reject(new Error(response.error_description ?? 'Google sign-in failed')),
          error_callback: (error) => reject(new Error(error.type ?? 'Google sign-in failed')),
        });
        client.requestAccessToken();
      });
      const credential = await signInWithCredential(auth, GoogleAuthProvider.credential(null, accessToken));
      await this.exchange(await credential.user.getIdToken());
    } catch (error: unknown) {
      this.error.set(this.message(error));
      throw error;
    } finally {
      this.busy.set(false);
    }
  }

  private loadGoogleScript(): Promise<void> {
    const existing = document.getElementById('google-gis-script');
    if (existing && (window as unknown as { google?: GoogleAccounts }).google) return Promise.resolve();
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

  /** Silently renews our JWT from the persisted Firebase identity on page load. */
  async restoreSession(): Promise<boolean> {
    if (this.restored) return !!this.auth?.currentUser;
    this.restored = true;
    if (!(await this.init()) || !this.auth) return false;
    const user = await new Promise<boolean>((resolve) => {
      const unsubscribe = onAuthStateChanged(this.auth!, (current) => {
        unsubscribe();
        resolve(!!current);
      });
    });
    if (!user || !this.auth.currentUser) return false;
    try {
      await this.exchange(await this.auth.currentUser.getIdToken());
      return true;
    } catch {
      return false;
    }
  }

  async signOut(): Promise<void> {
    this.restored = false;
    if (this.auth) await signOut(this.auth);
  }

  private async exchange(idToken: string): Promise<AuthResponse> {
    const response = await firstValueFrom(this.http.post<ApiResponse<AuthResponse>>(
      `${environment.apiBaseUrl}/auth/google/verify`, { idToken }));
    this.adminAuth.storeSession(response.data);
    // Hydrate the session from the backend so saved profile data (not Google fields) is authoritative.
    await firstValueFrom(this.adminAuth.verifySession());
    this.restored = true;
    return response.data;
  }

  private async requireAuth(): Promise<Auth> {
    if (!(await this.init()) || !this.auth) {
      throw new Error('Firebase sign-in is not configured on this server');
    }
    return this.auth;
  }

  private message(error: unknown): string {
    const code = (error as { code?: string })?.code;
    const text = (error as { message?: string })?.message ?? 'Google sign-in failed';
    return code ? `${text} (${code})` : text;
  }
}
