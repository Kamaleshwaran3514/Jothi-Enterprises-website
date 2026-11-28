import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jothienterprises.app',
  appName: 'Jothi Enterprises',
  webDir: 'dist/mobile/browser',
  server: {
    // Backend is HTTP during local development, so the WebView must not be HTTPS.
    androidScheme: 'http',
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'alert', 'sound'],
    },
  },
};

export default config;
