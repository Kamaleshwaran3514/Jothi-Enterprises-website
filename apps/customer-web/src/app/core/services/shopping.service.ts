import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import {
  CreateOrderResult,
  Order,
  OrderSummary,
  RazorpayPaymentResult,
  RefundInfo,
} from '../models/order.model';
import { PageResponse } from '../models/product.model';
import {
  Address,
  AddressRequest,
  Cart,
  CheckoutSummary,
  CouponResult,
  WishlistItem,
} from '../models/shopping.model';

@Injectable({ providedIn: 'root' })
export class ShoppingService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  // ---------- Addresses ----------
  addresses(): Observable<Address[]> {
    return this.http.get<ApiResponse<Address[]>>(`${this.base}/addresses`)
      .pipe(map((response) => response.data));
  }

  addAddress(request: AddressRequest): Observable<Address> {
    return this.http.post<ApiResponse<Address>>(`${this.base}/addresses`, request)
      .pipe(map((response) => response.data));
  }

  updateAddress(id: number, request: AddressRequest): Observable<Address> {
    return this.http.put<ApiResponse<Address>>(`${this.base}/addresses/${id}`, request)
      .pipe(map((response) => response.data));
  }

  deleteAddress(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/addresses/${id}`);
  }

  // ---------- Cart ----------
  cart(): Observable<Cart> {
    return this.http.get<ApiResponse<Cart>>(`${this.base}/cart`)
      .pipe(map((response) => response.data));
  }

  addToCart(variantId: number, quantity = 1): Observable<Cart> {
    return this.http.post<ApiResponse<Cart>>(`${this.base}/cart/items`, { variantId, quantity })
      .pipe(map((response) => response.data));
  }

  updateCartItem(variantId: number, quantity: number): Observable<Cart> {
    return this.http.put<ApiResponse<Cart>>(`${this.base}/cart/items/${variantId}?quantity=${quantity}`, {})
      .pipe(map((response) => response.data));
  }

  removeCartItem(variantId: number): Observable<Cart> {
    return this.http.delete<ApiResponse<Cart>>(`${this.base}/cart/items/${variantId}`)
      .pipe(map((response) => response.data));
  }

  clearCart(): Observable<Cart> {
    return this.http.delete<ApiResponse<Cart>>(`${this.base}/cart`)
      .pipe(map((response) => response.data));
  }

  applyCoupon(code: string): Observable<Cart> {
    return this.http.post<ApiResponse<Cart>>(`${this.base}/cart/coupon`, { code })
      .pipe(map((response) => response.data));
  }

  removeCoupon(): Observable<Cart> {
    return this.http.delete<ApiResponse<Cart>>(`${this.base}/cart/coupon`)
      .pipe(map((response) => response.data));
  }

  validateCoupon(code: string): Observable<CouponResult> {
    return this.http.post<ApiResponse<CouponResult>>(`${this.base}/coupons/validate`, { code })
      .pipe(map((response) => response.data));
  }

  // ---------- Wishlist ----------
  wishlist(): Observable<WishlistItem[]> {
    return this.http.get<ApiResponse<WishlistItem[]>>(`${this.base}/wishlist`)
      .pipe(map((response) => response.data));
  }

  addToWishlist(productId: number): Observable<WishlistItem[]> {
    return this.http.post<ApiResponse<WishlistItem[]>>(`${this.base}/wishlist/${productId}`, {})
      .pipe(map((response) => response.data));
  }

  removeFromWishlist(productId: number): Observable<WishlistItem[]> {
    return this.http.delete<ApiResponse<WishlistItem[]>>(`${this.base}/wishlist/${productId}`)
      .pipe(map((response) => response.data));
  }

  // ---------- Checkout ----------
  checkoutSummary(addressId?: number): Observable<CheckoutSummary> {
    const params = addressId ? `?addressId=${addressId}` : '';
    return this.http.get<ApiResponse<CheckoutSummary>>(`${this.base}/checkout/summary${params}`)
      .pipe(map((response) => response.data));
  }

  // ---------- Orders and payments ----------
  placeOrder(addressId: number, couponCode?: string, paymentMethod?: 'ONLINE' | 'COD'): Observable<CreateOrderResult> {
    return this.http.post<ApiResponse<CreateOrderResult>>(`${this.base}/orders`, {
      addressId,
      couponCode: couponCode ?? null,
      paymentMethod: paymentMethod ?? 'ONLINE',
    }).pipe(map((response) => response.data));
  }

  verifyPayment(payment: RazorpayPaymentResult): Observable<Order> {
    return this.http.post<ApiResponse<Order>>(`${this.base}/payments/verify`, payment)
      .pipe(map((response) => response.data));
  }

  orders(page = 0, size = 10): Observable<PageResponse<OrderSummary>> {
    return this.http.get<ApiResponse<PageResponse<OrderSummary>>>(`${this.base}/orders?page=${page}&size=${size}`)
      .pipe(map((response) => response.data));
  }

  order(orderNumber: string): Observable<Order> {
    return this.http.get<ApiResponse<Order>>(`${this.base}/orders/${orderNumber}`)
      .pipe(map((response) => response.data));
  }

  cancelOrder(orderNumber: string, reason: string): Observable<void> {
    return this.http.post<ApiResponse<null>>(`${this.base}/orders/${orderNumber}/cancel`, { reason })
      .pipe(map(() => undefined));
  }

  requestRefund(orderNumber: string, reason: string): Observable<RefundInfo> {
    return this.http.post<ApiResponse<RefundInfo>>(
      `${this.base}/orders/${orderNumber}/refund?reason=${encodeURIComponent(reason)}`, {})
      .pipe(map((response) => response.data));
  }

  downloadInvoice(orderNumber: string): Observable<Blob> {
    return this.http.get(`${this.base}/orders/${orderNumber}/invoice`, { responseType: 'blob' });
  }
}
