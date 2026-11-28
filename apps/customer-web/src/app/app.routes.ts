import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { FirebaseLoginComponent } from './pages/auth/firebase-login/firebase-login.component';
import { ContactComponent } from './pages/contact/contact.component';
import { InfoComponent } from './pages/info/info.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';
import { ProductListComponent } from './pages/products/product-list.component';
import { ProductDetailComponent } from './pages/products/product-detail.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { CartPageComponent } from './pages/cart/cart-page.component';
import { WishlistPageComponent } from './pages/wishlist/wishlist-page.component';
import { AddressesPageComponent } from './pages/addresses/addresses-page.component';
import { CheckoutPageComponent } from './pages/checkout/checkout-page.component';
import { OrdersPageComponent } from './pages/orders/orders-page.component';
import { OrderDetailComponent } from './pages/orders/order-detail.component';
import { OrderSuccessComponent } from './pages/order-success/order-success.component';
import { OrderCancelledComponent } from './pages/order-cancelled/order-cancelled.component';
import { authGuard } from './core/guards/auth.guard';
import { INFO_PAGES } from './pages/info/info-pages';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Jothi Enterprises | Herbal & Natural Products' },
  { path: 'products', component: ProductListComponent, title: 'Shop all | Jothi Enterprises' },
  { path: 'product/:slug', component: ProductDetailComponent, title: 'Product | Jothi Enterprises' },
  { path: 'login', component: FirebaseLoginComponent, title: 'Sign in | Jothi Enterprises' },
  { path: 'register', redirectTo: 'login' },
  { path: 'free-login', redirectTo: 'login' },
  { path: 'firebase-login', redirectTo: 'login' },
  { path: 'auth/magic-link', redirectTo: 'login' },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard], title: 'My profile | Jothi Enterprises' },
  { path: 'cart', component: CartPageComponent, canActivate: [authGuard], title: 'Your cart | Jothi Enterprises' },
  { path: 'wishlist', component: WishlistPageComponent, canActivate: [authGuard], title: 'Wishlist | Jothi Enterprises' },
  { path: 'addresses', component: AddressesPageComponent, canActivate: [authGuard], title: 'Addresses | Jothi Enterprises' },
  { path: 'checkout', component: CheckoutPageComponent, canActivate: [authGuard], title: 'Checkout | Jothi Enterprises' },
  { path: 'orders', component: OrdersPageComponent, canActivate: [authGuard], title: 'Your orders | Jothi Enterprises' },
  { path: 'orders/:orderNumber', component: OrderDetailComponent, canActivate: [authGuard], title: 'Order details | Jothi Enterprises' },
  { path: 'order-success', component: OrderSuccessComponent, canActivate: [authGuard], title: 'Thank you | Jothi Enterprises' },
  { path: 'order-cancelled', component: OrderCancelledComponent, canActivate: [authGuard], title: 'Order cancelled | Jothi Enterprises' },
  { path: 'contact', component: ContactComponent, title: 'Contact us | Jothi Enterprises' },
  ...Object.entries(INFO_PAGES).map(([path, page]) => ({
    path,
    component: InfoComponent,
    title: `${page.title} | Jothi Enterprises`,
    data: { page },
  })),
  { path: '**', component: NotFoundComponent, title: 'Page not found | Jothi Enterprises' },
];
