import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  AuthResponse,
  MagicLinkSentResponse,
  OtpSentResponse,
  Profile,
  TotpEnrollResponse,
  SendOtpRequest,
  UpdateProfileRequest,
  VerifyOtpRequest,
} from '../models/api.model';

export interface SessionUser {
  email: string;
  fullName: string;
  mobile: string;
  roles: string[];
  avatarUrl?: string | null;
}

/** OTP-only authentication. Tokens are stored for API calls, never treated as proof of identity. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private static readonly TOKEN_KEY = 'jothi_customer_token';
  private static readonly REFRESH_KEY = 'jothi_customer_refresh';
  private readonly userState = signal<SessionUser | null>(null);

  readonly user = this.userState.asReadonly();

  get token(): string | null { return localStorage.getItem(AuthService.TOKEN_KEY); }
  isLoggedIn(): boolean { return this.userState() !== null; }

  /** Server-verified session check used by route guards. */
  verifySession(): Observable<boolean> {
    if (!this.token) {
      this.userState.set(null);
      return new Observable<boolean>((subscriber) => { subscriber.next(false); subscriber.complete(); });
    }
    return this.me().pipe(
      map(() => true),
      catchError(() => {
        this.clearTokens();
        this.userState.set(null);
        return new Observable<boolean>((subscriber) => { subscriber.next(false); subscriber.complete(); });
      }),
    );
  }

  sendRegisterOtp(request: SendOtpRequest): Observable<OtpSentResponse> {
    return this.postOtp(`${environment.apiBaseUrl}/auth/register/send-otp`, request);
  }

  verifyRegisterOtp(request: VerifyOtpRequest): Observable<AuthResponse> {
    return this.postAuth(`${environment.apiBaseUrl}/auth/register/verify-otp`, request);
  }

  sendLoginOtp(mobile: string): Observable<OtpSentResponse> {
    return this.postOtp(`${environment.apiBaseUrl}/auth/login/send-otp`, { mobile });
  }

  verifyLoginOtp(request: VerifyOtpRequest): Observable<AuthResponse> {
    return this.postAuth(`${environment.apiBaseUrl}/auth/login/verify-otp`, request);
  }

  sendEmailLoginOtp(email: string): Observable<OtpSentResponse> {
    return this.postOtp(`${environment.apiBaseUrl}/auth/login/email/send-otp`, { email });
  }

  verifyEmailLoginOtp(email: string, otp: string): Observable<AuthResponse> {
    return this.postAuth(`${environment.apiBaseUrl}/auth/login/email/verify-otp`, { email, otp });
  }

  resendOtp(mobile: string, purpose: 'REGISTER' | 'LOGIN'): Observable<OtpSentResponse> {
    return this.postOtp(`${environment.apiBaseUrl}/auth/resend-otp`, { mobile, purpose });
  }

  resendEmailOtp(email: string): Observable<OtpSentResponse> {
    return this.postOtp(`${environment.apiBaseUrl}/auth/resend-otp`, { email, purpose: 'EMAIL_LOGIN' });
  }

  refresh(): Observable<AuthResponse> {
    const refreshToken = localStorage.getItem(AuthService.REFRESH_KEY);
    return this.http.post<ApiResponse<AuthResponse>>(`${environment.apiBaseUrl}/auth/refresh`, { refreshToken })
      .pipe(map((response) => response.data), tap((result) => this.persist(result)));
  }

  totpEnrollStart(request: { fullName: string; email: string; mobile?: string }): Observable<TotpEnrollResponse> {
    return this.http.post<ApiResponse<TotpEnrollResponse>>(
      `${environment.apiBaseUrl}/auth/totp/enroll/start`, request)
      .pipe(map((response) => response.data));
  }

  totpEnrollVerify(email: string, code: string): Observable<AuthResponse> {
    return this.postAuth(`${environment.apiBaseUrl}/auth/totp/enroll/verify`, { email, code });
  }

  totpLoginVerify(email: string, code: string): Observable<AuthResponse> {
    return this.postAuth(`${environment.apiBaseUrl}/auth/totp/login/verify`, { email, code });
  }

  sendMagicLink(email: string): Observable<MagicLinkSentResponse> {
    return this.http.post<ApiResponse<MagicLinkSentResponse>>(
      `${environment.apiBaseUrl}/auth/magic-link/send`, { email })
      .pipe(map((response) => response.data));
  }

  verifyMagicLink(token: string): Observable<AuthResponse> {
    return this.postAuth(`${environment.apiBaseUrl}/auth/magic-link/verify`, { token });
  }

  me(): Observable<Profile> {
    return this.http.get<ApiResponse<Profile>>(`${environment.apiBaseUrl}/users/me`).pipe(
      map((response) => response.data),
      tap((profile) => this.userState.set({
        email: profile.email, fullName: profile.fullName, mobile: profile.phone ?? '', roles: profile.roles, avatarUrl: profile.avatarUrl,
      })),
    );
  }

  updateProfile(request: UpdateProfileRequest): Observable<Profile> {
    return this.http.put<ApiResponse<Profile>>(`${environment.apiBaseUrl}/users/me`, request).pipe(
      map((response) => response.data),
      tap((profile) => this.userState.set({
        email: profile.email, fullName: profile.fullName, mobile: profile.phone ?? '', roles: profile.roles, avatarUrl: profile.avatarUrl,
      })),
    );
  }

  logout(): void {
    const refreshToken = localStorage.getItem(AuthService.REFRESH_KEY);
    this.http.post(`${environment.apiBaseUrl}/auth/logout`, { refreshToken }).subscribe({
      complete: () => this.clearSession(),
      error: () => this.clearSession(),
    });
  }

  private postOtp(url: string, body: unknown): Observable<OtpSentResponse> {
    return this.http.post<ApiResponse<OtpSentResponse>>(url, body).pipe(map((response) => response.data));
  }

  private postAuth(url: string, body: unknown): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(url, body).pipe(
      map((response) => response.data),
      tap((result) => this.persist(result)),
    );
  }

  /** Public so the Firebase exchange can store the same backend-issued session. */
  persist(result: AuthResponse): void {
    localStorage.setItem(AuthService.TOKEN_KEY, result.token);
    localStorage.setItem(AuthService.REFRESH_KEY, result.refreshToken);
    this.userState.set({
      email: result.email, fullName: result.fullName, mobile: result.mobile, roles: result.roles,
    });
  }

  private clearTokens(): void {
    localStorage.removeItem(AuthService.TOKEN_KEY);
    localStorage.removeItem(AuthService.REFRESH_KEY);
  }

  private clearSession(): void {
    this.clearTokens();
    this.userState.set(null);
  }
}
