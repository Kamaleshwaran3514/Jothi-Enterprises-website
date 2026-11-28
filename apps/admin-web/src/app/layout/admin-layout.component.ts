import { Component, Injector, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminAuthService } from '../core/services/admin-auth.service';
import { AdminChatbotComponent } from '../shared/admin-chatbot/admin-chatbot.component';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AdminChatbotComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
})
export class AdminLayoutComponent {
  readonly auth = inject(AdminAuthService);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  readonly menuOpen = signal(false);
  readonly profileOpen = signal(false);

  readonly initials = computed(() => {
    const session = this.auth.session();
    const source = session?.fullName?.trim() || session?.email || 'A';
    return source
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  });

  readonly roleLabel = computed(() => {
    const roles = this.auth.session()?.roles ?? [];
    if (roles.includes('ROLE_SUPER_ADMIN')) return 'Super admin';
    if (roles.includes('ROLE_ADMIN')) return 'Administrator';
    return roles[0]?.replace('ROLE_', '').toLowerCase() ?? 'Account';
  });

  readonly isSuperAdmin = computed(() =>
    this.auth.session()?.roles.includes('ROLE_SUPER_ADMIN') ?? false,
  );

  readonly sections: Array<{
    label: string; icon: string; route: string; enabled: boolean; superOnly?: boolean;
  }> = [
    { label: 'Dashboard', icon: '◫', route: '/dashboard', enabled: true },
    { label: 'Products', icon: '▦', route: '/products', enabled: true },
    { label: 'Orders', icon: '▣', route: '/orders', enabled: true },
    { label: 'Customers', icon: '◉', route: '/customers', enabled: true },
    { label: 'Coupons', icon: '◇', route: '/coupons', enabled: true },
    { label: 'Reviews', icon: '★', route: '/reviews', enabled: true },
    { label: 'Categories', icon: '▤', route: '/categories', enabled: true },
    { label: 'Inventory', icon: '▥', route: '/inventory', enabled: true },
    { label: 'Payments', icon: '₹', route: '/payments', enabled: true },
    { label: 'Refunds', icon: '↩', route: '/refunds', enabled: true },
    { label: 'Reports', icon: '◈', route: '/reports', enabled: true },
    { label: 'Cancelled orders', icon: '✕', route: '/cancelled-orders', enabled: true },
    { label: 'Administrators', icon: '♛', route: '/admins', enabled: true, superOnly: true },
  ];

  logout(): void {
    void (async () => {
      const { FirebaseAuthService } = await import('../core/services/firebase-auth.service');
      await this.injector.get(FirebaseAuthService).signOut();
      this.auth.logout();
      this.menuOpen.set(false);
      this.profileOpen.set(false);
      await this.router.navigateByUrl('/login');
    })();
  }
}
