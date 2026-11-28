import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ShoppingService } from './shopping.service';
import { Cart } from '../models/shopping.model';

describe('ShoppingService', () => {
  let service: ShoppingService;
  let http: HttpTestingController;

  const emptyCart: Cart = {
    items: [], itemCount: 0, subtotal: 0, couponCode: null,
    discount: 0, deliveryCharge: 0, tax: 0, total: 0,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ShoppingService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('adds a variant to the cart and unwraps the response', () => {
    service.addToCart(7, 2).subscribe((cart) => expect(cart.itemCount).toBe(0));
    const request = http.expectOne((req) => req.url.endsWith('/cart/items'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ variantId: 7, quantity: 2 });
    request.flush({ success: true, message: 'OK', data: emptyCart, errors: {}, timestamp: '' });
  });

  it('applies a coupon through the cart endpoint', () => {
    service.applyCoupon('WELCOME10').subscribe((cart) => expect(cart.subtotal).toBe(0));
    const request = http.expectOne((req) => req.url.endsWith('/cart/coupon'));
    expect(request.request.body).toEqual({ code: 'WELCOME10' });
    request.flush({ success: true, message: 'OK', data: emptyCart, errors: {}, timestamp: '' });
  });

  it('loads the checkout summary with the selected address', () => {
    service.checkoutSummary(3).subscribe((summary) => expect(summary.paymentStage).toBeTruthy());
    const request = http.expectOne((req) => req.url.includes('/checkout/summary?addressId=3'));
    request.flush({
      success: true, message: 'OK',
      data: {
        items: [], address: { id: 3 }, subtotal: 0, discount: 0,
        deliveryCharge: 0, tax: 0, total: 0, couponCode: null,
        paymentStage: 'PAYMENT_INTEGRATION_PHASE_4',
      },
      errors: {}, timestamp: '',
    });
  });
});
