import { Component, OnInit, inject, signal } from '@angular/core';
import { GoogleAuthService } from '../../../core/services/google-auth.service';

@Component({
  selector: 'app-firebase-login',
  templateUrl: './firebase-login.component.html',
  styleUrl: './firebase-login.component.scss',
})
export class FirebaseLoginComponent implements OnInit {
  private readonly google = inject(GoogleAuthService);
  readonly ready = signal(false);

  async ngOnInit(): Promise<void> {
    const available = await this.google.init();
    this.ready.set(available);
    if (available) setTimeout(() => void this.google.renderButton('google-signin-button'), 0);
  }
}
