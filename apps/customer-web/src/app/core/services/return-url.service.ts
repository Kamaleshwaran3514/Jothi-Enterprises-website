import { Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/** Remembers the last internal page so the addresses form can return the customer there. */
@Injectable({ providedIn: 'root' })
export class ReturnUrlService {
  private readonly router = inject(Router);
  readonly previousUrl = signal<string | null>(null);

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        const path = event.urlAfterRedirects.split('?')[0];
        if (path !== '/addresses') this.previousUrl.set(path);
      });
  }

  /** Accept only safe internal paths; never redirect outside the app. */
  resolve(preferred: string | null): string {
    for (const raw of [preferred, this.previousUrl()]) {
      if (!raw) continue;
      const path = raw.split('?')[0];
      if (path.startsWith('/') && !path.startsWith('//')
        && path !== '/addresses' && path !== '/login' && path !== '/') return path;
    }
    return '/checkout';
  }
}
