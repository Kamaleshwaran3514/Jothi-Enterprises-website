import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { AuthResponse, Profile } from '../models/admin-auth.model';

@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly http = inject(HttpClient);
  private static readonly TOKEN_KEY = 'jothi_admin_token';
  private static readonly REFRESH_KEY = 'jothi_admin_refresh';
  private readonly sessionState = signal<Profile | null>(null);

  readonly session = this.sessionState.asReadonly();

  get token(): string | null { return localStorage.getItem(AdminAuthService.TOKEN_KEY); }
  isAdmin(): boolean {
    return this.sessionState()?.roles.some((role) => role === 'ROLE_ADMIN' || role === 'ROLE_SUPER_ADMIN') ?? false;
  }

  /** Server-verified session check; localStorage is never proof of admin identity. */
  verifySession(): Observable<boolean> {
    if (!this.token) {
      this.sessionState.set(null);
      return new Observable<boolean>((subscriber) => { subscriber.next(false); subscriber.complete(); });
    }
    return this.http.get<ApiResponse<Profile>>(`${environment.apiBaseUrl}/users/me`).pipe(
      map((response) => response.data),
      tap((profile) => this.sessionState.set(profile)),
      map(() => this.isAdmin()),
      catchError(() => {
        this.clear();
        return new Observable<boolean>((subscriber) => { subscriber.next(false); subscriber.complete(); });
      }),
    );
  }

  logout(): void {
    const refreshToken = localStorage.getItem(AdminAuthService.REFRESH_KEY);
    this.http.post(`${environment.apiBaseUrl}/auth/logout`, { refreshToken }).subscribe({
      complete: () => this.clear(),
      error: () => this.clear(),
    });
  }

  private clear(): void {
    localStorage.removeItem(AdminAuthService.TOKEN_KEY);
    localStorage.removeItem(AdminAuthService.REFRESH_KEY);
    this.sessionState.set(null);
  }

  /** Public so the Firebase exchange can store the same backend-issued session. */
  storeSession(result: AuthResponse): void {
    localStorage.setItem(AdminAuthService.TOKEN_KEY, result.token);
    localStorage.setItem(AdminAuthService.REFRESH_KEY, result.refreshToken);
    this.sessionState.set({
      email: result.email, fullName: result.fullName, phone: result.mobile, roles: result.roles,
    });
  }
}
