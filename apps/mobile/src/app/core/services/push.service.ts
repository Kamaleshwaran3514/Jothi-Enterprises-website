import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { environment } from '../../../environments/environment';

/**
 * Push notifications are only initialised on a native device and only when the user grants
 * permission. Firebase credentials are a deployment concern (google-services.json /
 * GoogleService-Info.plist), never hardcoded here.
 */
@Injectable({ providedIn: 'root' })
export class PushService {
  private listenersAttached = false;

  async initialise(): Promise<void> {
    if (!environment.pushNotificationsEnabled || !Capacitor.isNativePlatform()) {
      return;
    }

    try {
      const permission = await PushNotifications.requestPermissions();
      if (permission.receive !== 'granted') {
        return;
      }

      await PushNotifications.register();

      if (!this.listenersAttached) {
        this.listenersAttached = true;
        await PushNotifications.addListener('registration', (token) => {
          console.info('Push registration token received:', token.value.substring(0, 8) + '…');
        });
        await PushNotifications.addListener('registrationError', (error) => {
          console.warn('Push registration failed', error);
        });
        await PushNotifications.addListener('pushNotificationReceived', (notification) => {
          console.info('Push received:', notification.title);
        });
      }
    } catch (error) {
      console.warn('Push notifications unavailable on this device', error);
    }
  }
}
