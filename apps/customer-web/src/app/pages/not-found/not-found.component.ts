import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="container not-found">
      <span class="eyebrow">404</span>
      <h1>This page has wandered off</h1>
      <p>Let's get you back to the Jothi Enterprises collection.</p>
      <a class="btn-primary" routerLink="/">Back to home</a>
    </section>
  `,
  styles: `
    @use 'tokens' as *;
    .not-found { text-align: center; padding-block: $space-8; }
    p { color: $muted; margin-bottom: $space-5; }
  `,
})
export class NotFoundComponent {}
