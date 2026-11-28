export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors: Record<string, string>;
  timestamp: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInMs: number;
  email: string;
  fullName: string;
  mobile: string;
  roles: string[];
  refreshToken: string;
  devMode: boolean;
}

export interface OtpSentResponse {
  mobile: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  provider: string;
  devMode: boolean;
  emailSent: boolean;
}

export interface SendOtpRequest {
  mobile: string;
  fullName?: string;
  email?: string;
}

export interface VerifyOtpRequest {
  mobile: string;
  otp: string;
}

export interface TotpEnrollResponse {
  email: string;
  secret: string;
  otpauthUri: string;
  message: string;
}

export interface MagicLinkSentResponse {
  email: string;
  expiresInSeconds: number;
}

export interface Profile {
  email: string;
  fullName: string;
  phone: string | null;
  firebaseUid?: string | null;
  avatarUrl?: string | null;
  roles: string[];
}

export interface UpdateProfileRequest {
  fullName: string;
  phone: string;
  avatarUrl?: string | null;
}
