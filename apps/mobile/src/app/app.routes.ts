import { Routes } from '@angular/router';
import { TabsPage } from './pages/tabs/tabs.page';
import { HomePage } from './pages/home/home.page';
import { ShopPage } from './pages/shop/shop.page';
import { ProductDetailPage } from './pages/product-detail/product-detail.page';
import { RegisterPage } from './pages/register/register.page';
import { LoginPage } from './pages/login/login.page';
import { FreeLoginComponent } from './pages/auth/free-login/free-login.component';
import { MagicLinkComponent } from './pages/auth/magic-link/magic-link.component';
import { CartPage } from './pages/cart/cart.page';
import { WishlistPage } from './pages/wishlist/wishlist.page';
import { OrdersPage } from './pages/orders/orders.page';
import { OrderDetailPage } from './pages/order-detail/order-detail.page';
import { ProfilePage } from './pages/profile/profile.page';
import { CheckoutPage } from './pages/checkout/checkout.page';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tabs/home' },
  { path: 'login', component: LoginPage, title: 'Sign in | Jothi Enterprises' },
  { path: 'register', component: RegisterPage, title: 'Register | Jothi Enterprises' },
  { path: 'free-login', component: FreeLoginComponent, title: 'Passwordless sign in | Jothi Enterprises' },
  { path: 'firebase-login', loadComponent: () => import('./pages/auth/firebase-login/firebase-login.component').then((m) => m.FirebaseLoginComponent), title: 'Firebase sign in | Jothi Enterprises' },
  { path: 'auth/magic-link', component: MagicLinkComponent, title: 'Signing in | Jothi Enterprises' },
  { path: 'product/:slug', component: ProductDetailPage, title: 'Product | Jothi Enterprises' },
  { path: 'checkout', component: CheckoutPage, canActivate: [authGuard], title: 'Checkout | Jothi Enterprises' },
  { path: 'orders/:orderNumber', component: OrderDetailPage, canActivate: [authGuard], title: 'Order | Jothi Enterprises' },
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      { path: 'home', component: HomePage, title: 'Jothi Enterprises' },
      { path: 'shop', component: ShopPage, title: 'Shop | Jothi Enterprises' },
      { path: 'cart', component: CartPage, canActivate: [authGuard], title: 'Cart | Jothi Enterprises' },
      { path: 'wishlist', component: WishlistPage, canActivate: [authGuard], title: 'Wishlist | Jothi Enterprises' },
      { path: 'orders', component: OrdersPage, canActivate: [authGuard], title: 'Orders | Jothi Enterprises' },
      { path: 'profile', component: ProfilePage, title: 'Profile | Jothi Enterprises' },
    ],
  },
  { path: '**', redirectTo: 'tabs/home' },
];
