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
}

export interface TotpEnrollResponse {
  email: string;
  secret: string;
  otpauthUri: string;
  message: string;
}

export interface Profile {
  email: string;
  fullName: string;
  phone: string | null;
  firebaseUid?: string | null;
  roles: string[];
}
