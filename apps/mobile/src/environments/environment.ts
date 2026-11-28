import { Capacitor } from '@capacitor/core';

/**
 * Backend base URL for the mobile app.
 * - Android emulator: 10.0.2.2 reaches the host machine.
 * - Browser dev server (port 4202): localhost reaches the host machine.
 * - Physical device: replace the native URL with your computer's LAN IP, e.g. http://192.168.1.10:8080/api/v1.
 * - Production: point to your HTTPS backend domain.
 */
const nativeApiBaseUrl = 'http://10.0.2.2:8080/api/v1';
const browserApiBaseUrl = 'http://localhost:8080/api/v1';

export const environment = {
  production: false,
  apiBaseUrl: Capacitor.isNativePlatform() ? nativeApiBaseUrl : browserApiBaseUrl,

  /**
   * Set true ONLY after adding google-services.json (Android) / GoogleService-Info.plist (iOS).
   * Calling the native push register() without Firebase files crashes the app at startup.
   */
  pushNotificationsEnabled: false,
};
