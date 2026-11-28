import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, tap } from 'rxjs';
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
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private static readonly TOKEN_KEY = 'jothi_mobile_token';
  private static readonly REFRESH_KEY = 'jothi_mobile_refresh';
  private readonly userState = signal<SessionUser | null>(null);

  readonly user = this.userState.asReadonly();

  get token(): string | null { return localStorage.getItem(AuthService.TOKEN_KEY); }
  isLoggedIn(): boolean { return this.userState() !== null; }

  verifySession(): Observable<boolean> {
    if (!this.token) {
      this.userState.set(null);
      return new Observable<boolean>((subscriber) => { subscriber.next(false); subscriber.complete(); });
    }
    return this.me().pipe(
      map(() => true),
      catchError(() => {
        this.clear();
        return new Observable<boolean>((subscriber) => { subscriber.next(false); subscriber.complete(); });
      }),
    );
  }

  sendRegisterOtp(request: SendOtpRequest): Observable<OtpSentResponse> {
    return this.http.post<ApiResponse<OtpSentResponse>>(
      `${environment.apiBaseUrl}/auth/register/send-otp`, request)
      .pipe(map((response) => response.data));
  }

  verifyRegisterOtp(request: VerifyOtpRequest): Observable<AuthResponse> {
    return this.postAuth(`${environment.apiBaseUrl}/auth/register/verify-otp`, request);
  }

  sendLoginOtp(mobile: string): Observable<OtpSentResponse> {
    return this.http.post<ApiResponse<OtpSentResponse>>(
      `${environment.apiBaseUrl}/auth/login/send-otp`, { mobile })
      .pipe(map((response) => response.data));
  }

  verifyLoginOtp(request: VerifyOtpRequest): Observable<AuthResponse> {
    return this.postAuth(`${environment.apiBaseUrl}/auth/login/verify-otp`, request);
  }

  sendEmailLoginOtp(email: string): Observable<OtpSentResponse> {
    return this.http.post<ApiResponse<OtpSentResponse>>(
      `${environment.apiBaseUrl}/auth/login/email/send-otp`, { email })
      .pipe(map((response) => response.data));
  }

  verifyEmailLoginOtp(email: string, otp: string): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(
      `${environment.apiBaseUrl}/auth/login/email/verify-otp`, { email, otp })
      .pipe(map((response) => response.data), tap((result) => this.persist(result)));
  }

  resendOtp(mobile: string, purpose: 'REGISTER' | 'LOGIN'): Observable<OtpSentResponse> {
    return this.http.post<ApiResponse<OtpSentResponse>>(
      `${environment.apiBaseUrl}/auth/resend-otp`, { mobile, purpose })
      .pipe(map((response) => response.data));
  }

  resendEmailOtp(email: string): Observable<OtpSentResponse> {
    return this.http.post<ApiResponse<OtpSentResponse>>(
      `${environment.apiBaseUrl}/auth/resend-otp`, { email, purpose: 'EMAIL_LOGIN' })
      .pipe(map((response) => response.data));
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
        email: profile.email, fullName: profile.fullName, mobile: profile.phone ?? '', roles: profile.roles,
      })),
    );
  }

  updateProfile(request: UpdateProfileRequest): Observable<Profile> {
    return this.http.put<ApiResponse<Profile>>(`${environment.apiBaseUrl}/users/me`, request).pipe(
      map((response) => response.data),
      tap((profile) => this.userState.set({
        email: profile.email, fullName: profile.fullName, mobile: profile.phone ?? '', roles: profile.roles,
      })),
    );
  }

  logout(): void {
    const refreshToken = localStorage.getItem(AuthService.REFRESH_KEY);
    this.http.post(`${environment.apiBaseUrl}/auth/logout`, { refreshToken }).subscribe({
      complete: () => this.clear(),
      error: () => this.clear(),
    });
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

  private clear(): void {
    localStorage.removeItem(AuthService.TOKEN_KEY);
    localStorage.removeItem(AuthService.REFRESH_KEY);
    this.userState.set(null);
  }
}
