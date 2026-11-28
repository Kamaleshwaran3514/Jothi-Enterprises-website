import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './layout/admin-layout.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AdminProductsComponent } from './pages/products/products.component';
import { AdminOrdersComponent } from './pages/orders/orders.component';
import { AdminCustomersComponent } from './pages/customers/customers.component';
import { AdminCouponsComponent } from './pages/coupons/coupons.component';
import { AdminReviewsComponent } from './pages/reviews/reviews.component';
import { AdminLoginComponent } from './pages/login/login.component';
import { CategoriesComponent } from './pages/categories/categories.component';
import { InventoryComponent } from './pages/inventory/inventory.component';
import { PaymentsComponent } from './pages/payments/payments.component';
import { RefundsComponent } from './pages/refunds/refunds.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { AdminsComponent } from './pages/admins/admins.component';
import { CancelledOrdersComponent } from './pages/cancelled-orders/cancelled-orders.component';
import { adminGuard } from './core/guards/admin.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';

export const routes: Routes = [
  { path: 'login', component: AdminLoginComponent, title: 'Admin sign in | Jothi Enterprises' },
  { path: 'firebase-login', redirectTo: 'login' },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent, title: 'Dashboard | Jothi Enterprises Admin' },
      { path: 'products', component: AdminProductsComponent, title: 'Products | Jothi Enterprises Admin' },
      { path: 'orders', component: AdminOrdersComponent, title: 'Orders | Jothi Enterprises Admin' },
      { path: 'customers', component: AdminCustomersComponent, title: 'Customers | Jothi Enterprises Admin' },
      { path: 'coupons', component: AdminCouponsComponent, title: 'Coupons | Jothi Enterprises Admin' },
      { path: 'reviews', component: AdminReviewsComponent, title: 'Reviews | Jothi Enterprises Admin' },
      { path: 'categories', component: CategoriesComponent, title: 'Categories | Jothi Enterprises Admin' },
      { path: 'inventory', component: InventoryComponent, title: 'Inventory | Jothi Enterprises Admin' },
      { path: 'payments', component: PaymentsComponent, title: 'Payments | Jothi Enterprises Admin' },
      { path: 'refunds', component: RefundsComponent, title: 'Refunds | Jothi Enterprises Admin' },
      { path: 'reports', component: ReportsComponent, title: 'Reports | Jothi Enterprises Admin' },
      { path: 'cancelled-orders', component: CancelledOrdersComponent, title: 'Cancelled orders | Jothi Enterprises Admin' },
      {
        path: 'admins',
        component: AdminsComponent,
        canActivate: [superAdminGuard],
        title: 'Administrators | Jothi Enterprises Admin',
      },

    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
