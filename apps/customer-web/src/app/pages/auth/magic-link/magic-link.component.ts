import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-magic-link',
  imports: [RouterLink],
  template: `
    <section class="auth-page">
      <div class="auth-card">
        <img src="brand/logo.svg" alt="Jothi Enterprises" width="170" height="38">
        <h1>Signing you in</h1>
        @if (message()) {
          <p role="status">{{ message() }}</p>
        } @else {
          <p>Verifying your one-time sign-in link…</p>
        }
        <p class="auth-footer"><a routerLink="/login">Back to sign in</a></p>
      </div>
    </section>
  `,
})
export class MagicLinkComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  readonly message = signal<string | null>(null);

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.message.set('This sign-in link is missing its token.');
      return;
    }
    this.auth.verifyMagicLink(token).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (error: unknown) => {
        this.message.set((error as { error?: { message?: string } })?.error?.message
          ?? 'This sign-in link is invalid or has expired.');
      },
    });
  }
}
