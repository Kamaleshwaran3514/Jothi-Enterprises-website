import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { InfoPage } from './info-pages';

@Component({
  selector: 'app-info-page',
  imports: [RouterLink],
  template: `
    <article class="container info-page">
      <span class="eyebrow">Jothi Enterprises</span>
      <h1>{{ page.title }}</h1>
      <p class="lead">{{ page.lead }}</p>
      @for (section of page.sections; track section.heading) {
        <section>
          <h2>{{ section.heading }}</h2>
          <p>{{ section.body }}</p>
        </section>
      }
      <p class="draft-note">{{ page.updated }}</p>
      <a class="btn-ghost" routerLink="/">Back to home</a>
    </article>
  `,
  styles: `
    @use 'tokens' as *;
    .info-page { max-width: 820px; padding-block: $space-7; }
    .lead { color: $muted; font-size: 1.08rem; }
    section { margin-top: $space-5; h2 { font-size: 1.3rem; } p { color: $muted; } }
    .draft-note {
      margin-top: $space-6; padding: $space-3 $space-4;
      border-left: 3px solid $gold; background: $cream;
      color: $muted; font-size: 0.85rem;
    }
  `,
})
export class InfoComponent {
  private readonly route = inject(ActivatedRoute);
  readonly page = this.route.snapshot.data['page'] as InfoPage;
}
