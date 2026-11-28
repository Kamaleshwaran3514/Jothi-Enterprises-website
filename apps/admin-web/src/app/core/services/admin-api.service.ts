import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import {
  AdminAccount,
  AdminCategory,
  AdminCoupon,
  AdminCustomer,
  AdminInventory,
  AdminOrder,
  AdminPayment,
  AdminProduct,
  AdminRefund,
  AdminReport,
  AdminReview,
  CategoryRequest,
  CreateAdminRequest,
  AdminNotification,
  Dashboard,
  Page,
  ProductDetail,
  ProductRequest,
  WeeklyReport,
} from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/admin`;

  dashboard(): Observable<Dashboard> {
    return this.http.get<ApiResponse<Dashboard>>(`${this.base}/dashboard`).pipe(map((r) => r.data));
  }

  notifications(): Observable<AdminNotification[]> {
    return this.http.get<ApiResponse<AdminNotification[]>>(`${this.base}/notifications`).pipe(map((r) => r.data));
  }

  markNotificationRead(id: number): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.base}/notifications/${id}/read`, {})
      .pipe(map(() => undefined));
  }

  weeklyReport(): Observable<WeeklyReport> {
    return this.http.get<ApiResponse<WeeklyReport>>(`${this.base}/weekly-report`).pipe(map((r) => r.data));
  }

  admins(page = 0): Observable<Page<AdminAccount>> {
    return this.http.get<ApiResponse<Page<AdminAccount>>>(`${this.base}/admins?page=${page}&size=20`)
      .pipe(map((r) => r.data));
  }

  createAdmin(request: CreateAdminRequest): Observable<AdminAccount> {
    return this.http.post<ApiResponse<AdminAccount>>(`${this.base}/admins`, request)
      .pipe(map((r) => r.data));
  }

  products(page = 0): Observable<Page<AdminProduct>> {
    return this.http.get<ApiResponse<Page<AdminProduct>>>(`${this.base}/products?page=${page}&size=20`)
      .pipe(map((r) => r.data));
  }

  productDetail(slug: string): Observable<ProductDetail> {
    return this.http.get<ApiResponse<ProductDetail>>(`${environment.apiBaseUrl}/products/${slug}`)
      .pipe(map((r) => r.data));
  }

  createProduct(request: ProductRequest): Observable<AdminProduct> {
    return this.http.post<ApiResponse<AdminProduct>>(`${this.base}/products`, request).pipe(map((r) => r.data));
  }

  updateProduct(id: number, request: ProductRequest): Observable<AdminProduct> {
    return this.http.put<ApiResponse<AdminProduct>>(`${this.base}/products/${id}`, request).pipe(map((r) => r.data));
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/products/${id}`).pipe(map(() => undefined));
  }

  adjustStock(variantId: number, delta: number, notes = 'Admin adjustment'): Observable<AdminProduct> {
    return this.http.put<ApiResponse<AdminProduct>>(
      `${this.base}/inventory/${variantId}?delta=${delta}&notes=${encodeURIComponent(notes)}`, {})
      .pipe(map((r) => r.data));
  }

  inventory(): Observable<AdminInventory[]> {
    return this.http.get<ApiResponse<AdminInventory[]>>(`${this.base}/inventory`).pipe(map((r) => r.data));
  }

  categories(): Observable<AdminCategory[]> {
    return this.http.get<ApiResponse<AdminCategory[]>>(`${this.base}/categories`).pipe(map((r) => r.data));
  }

  createCategory(request: CategoryRequest): Observable<AdminCategory> {
    return this.http.post<ApiResponse<AdminCategory>>(`${this.base}/categories`, request).pipe(map((r) => r.data));
  }

  updateCategory(id: number, request: CategoryRequest): Observable<AdminCategory> {
    return this.http.put<ApiResponse<AdminCategory>>(`${this.base}/categories/${id}`, request).pipe(map((r) => r.data));
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/categories/${id}`).pipe(map(() => undefined));
  }

  orders(page = 0, status = ''): Observable<Page<AdminOrder>> {
    const query = status ? `&status=${encodeURIComponent(status)}` : '';
    return this.http.get<ApiResponse<Page<AdminOrder>>>(`${this.base}/orders?page=${page}&size=20${query}`)
      .pipe(map((r) => r.data));
  }

  cancelledOrders(): Observable<Array<{ orderNumber: string; total: number; paymentStatus: string; createdAt: string; reason: string }>> {
    return this.http.get<ApiResponse<Array<{ orderNumber: string; total: number; paymentStatus: string; createdAt: string; reason: string }>>>(`${this.base}/cancelled-orders`)
      .pipe(map((r) => r.data));
  }

  updateOrderStatus(id: string, status: string): Observable<void> {
    return this.http.put<ApiResponse<void>>(`${this.base}/orders/${id}/status`, { status }).pipe(map(() => undefined));
  }

  createShipment(id: string, carrier: string, trackingNumber: string): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.base}/orders/${id}/shipment`, {
      carrier, trackingNumber, status: 'SHIPPED',
    }).pipe(map(() => undefined));
  }

  payments(): Observable<AdminPayment[]> {
    return this.http.get<ApiResponse<AdminPayment[]>>(`${this.base}/payments`).pipe(map((r) => r.data));
  }

  refunds(): Observable<AdminRefund[]> {
    return this.http.get<ApiResponse<AdminRefund[]>>(`${this.base}/refunds`).pipe(map((r) => r.data));
  }

  processRefund(refundId: number, approve: boolean): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.base}/refunds/${refundId}/process`, {
      approve, providerRefundId: null,
    }).pipe(map(() => undefined));
  }

  reports(): Observable<AdminReport> {
    return this.http.get<ApiResponse<AdminReport>>(`${this.base}/reports/summary`).pipe(map((r) => r.data));
  }

  customers(page = 0): Observable<Page<AdminCustomer>> {
    return this.http.get<ApiResponse<Page<AdminCustomer>>>(`${this.base}/customers?page=${page}&size=20`)
      .pipe(map((r) => r.data));
  }

  setCustomerStatus(id: number, enabled: boolean, locked: boolean): Observable<AdminCustomer> {
    return this.http.put<ApiResponse<AdminCustomer>>(
      `${this.base}/customers/${id}/status?enabled=${enabled}&locked=${locked}`, {})
      .pipe(map((r) => r.data));
  }

  coupons(): Observable<AdminCoupon[]> {
    return this.http.get<ApiResponse<AdminCoupon[]>>(`${this.base}/coupons`).pipe(map((r) => r.data));
  }

  private couponBody(request: {
    code: string; description: string; discountType: string; discountValue: number;
    minOrderAmount: number; maxDiscount: number | null; usageLimit: number | null; active: boolean;
  }) {
    return request;
  }

  createCoupon(request: {
    code: string; description: string; discountType: string; discountValue: number;
    minOrderAmount: number; maxDiscount: number | null; usageLimit: number | null; active: boolean;
  }): Observable<AdminCoupon> {
    return this.http.post<ApiResponse<AdminCoupon>>(`${this.base}/coupons`, this.couponBody(request))
      .pipe(map((r) => r.data));
  }

  updateCoupon(id: number, request: {
    code: string; description: string; discountType: string; discountValue: number;
    minOrderAmount: number; maxDiscount: number | null; usageLimit: number | null; active: boolean;
  }): Observable<AdminCoupon> {
    return this.http.put<ApiResponse<AdminCoupon>>(`${this.base}/coupons/${id}`, this.couponBody(request))
      .pipe(map((r) => r.data));
  }

  deleteCoupon(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/coupons/${id}`).pipe(map(() => undefined));
  }

  reviews(page = 0): Observable<Page<AdminReview>> {
    return this.http.get<ApiResponse<Page<AdminReview>>>(`${this.base}/reviews?page=${page}&size=20`)
      .pipe(map((r) => r.data));
  }

  approveReview(id: number, approved: boolean): Observable<void> {
    return this.http.put<ApiResponse<void>>(`${this.base}/reviews/${id}/approve?approved=${approved}`, {})
      .pipe(map(() => undefined));
  }

  deleteReview(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/reviews/${id}`).pipe(map(() => undefined));
  }
}
