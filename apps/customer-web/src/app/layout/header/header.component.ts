import { Component, Injector, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subject, catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { Product } from '../../core/models/product.model';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { ShoppingStateService } from '../../core/services/shopping-state.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  readonly auth = inject(AuthService);
  private readonly injector = inject(Injector);
  private readonly products = inject(ProductService);
  readonly shopping = inject(ShoppingStateService);
  private readonly router = inject(Router);
  private readonly searchInput$ = new Subject<string>();

  logout(): void {
    void (async () => {
      const { FirebaseAuthService } = await import('../../core/services/firebase-auth.service');
      await this.injector.get(FirebaseAuthService).signOut();
      this.auth.logout();
      this.closeMenu();
      await this.router.navigateByUrl('/login');
    })();
  }

  readonly menuOpen = signal(false);
  readonly suggestions = signal<Product[]>([]);
  readonly suggestionsVisible = signal(false);

  constructor() {
    this.searchInput$.pipe(
      debounceTime(200),
      switchMap((term) => term.trim().length < 2
        ? of([] as Product[])
        : this.products.search({ search: term.trim(), size: 6 }).pipe(
            map((page) => page.content),
            catchError(() => of([] as Product[])),
          )),
    ).subscribe((items) => {
      this.suggestions.set(items);
      this.suggestionsVisible.set(items.length > 0);
    });
  }

  onSearchInput(value: string): void {
    this.searchInput$.next(value);
  }

  hideSuggestions(): void {
    this.suggestionsVisible.set(false);
  }

  selectSuggestion(product: Product): void {
    this.hideSuggestions();
    void this.router.navigate(['/product', product.slug]);
  }

  search(term: string): void {
    this.hideSuggestions();
    const query = term.trim();
    void this.router.navigate(['/products'], { queryParams: query ? { q: query } : {} });
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
