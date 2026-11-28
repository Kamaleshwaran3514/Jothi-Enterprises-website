import { Component, OnInit, inject, signal } from '@angular/core';
import { GoogleAuthService } from '../../core/services/google-auth.service';

@Component({
  selector: 'app-admin-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class AdminLoginComponent implements OnInit {
  private readonly google = inject(GoogleAuthService);
  readonly ready = signal(false);

  async ngOnInit(): Promise<void> {
    const available = await this.google.init();
    this.ready.set(available);
    if (available) setTimeout(() => void this.google.renderButton('google-signin-button'), 0);
  }
}
