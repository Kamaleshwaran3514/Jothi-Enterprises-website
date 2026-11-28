import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-tabs',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="tabs-shell">
      <div class="tabs-content">
        <router-outlet></router-outlet>
      </div>
      <nav class="tabs-bar" aria-label="Main navigation">
        <a routerLink="/tabs/home" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
          <img src="brand/icons/home.svg" alt=""> <span>Home</span>
        </a>
        <a routerLink="/tabs/shop" routerLinkActive="active">
          <img src="brand/icons/leaf.svg" alt=""> <span>Shop</span>
        </a>
        <a routerLink="/tabs/cart" routerLinkActive="active">
          <img src="brand/icons/cart.svg" alt=""> <span>Cart</span>
        </a>
        <a routerLink="/tabs/orders" routerLinkActive="active">
          <img src="brand/icons/receipt.svg" alt=""> <span>Orders</span>
        </a>
        <a routerLink="/tabs/profile" routerLinkActive="active">
          <img src="brand/icons/user.svg" alt=""> <span>Profile</span>
        </a>
      </nav>
    </div>
  `,
  styles: `
    @use 'tokens' as *;
    .tabs-shell { display: flex; flex-direction: column; min-height: 100vh; }
    .tabs-content { flex: 1; padding-bottom: $space-4; }
    .tabs-bar {
      position: sticky; bottom: 0; z-index: 50;
      display: flex; justify-content: space-around; align-items: center;
      padding: $space-2 0 calc($space-2 + env(safe-area-inset-bottom));
      background: $white; border-top: 1px solid $line; box-shadow: 0 -2px 10px rgba(0,0,0,0.05);

      a { display: grid; justify-items: center; gap: 2px; padding: $space-2; color: $muted; font-size: 0.7rem; text-decoration: none; }
      a.active { color: $forest; font-weight: 700; }
      img { width: 22px; height: 22px; opacity: 0.6; }
      a.active img { opacity: 1; }
    }
  `,
})
export class TabsPage {}
