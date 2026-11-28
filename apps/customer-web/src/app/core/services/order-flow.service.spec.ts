import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ShoppingService } from './shopping.service';

describe('ShoppingService order flow', () => {
  let service: ShoppingService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ShoppingService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('places an order with the selected address', () => {
    service.placeOrder(9).subscribe((result) => expect(result.order.status).toBe('PENDING_PAYMENT'));
    const request = http.expectOne((req) => req.url.endsWith('/orders'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ addressId: 9, couponCode: null, paymentMethod: 'ONLINE' });
    request.flush({
      success: true, message: 'OK', timestamp: '', errors: {},
      data: {
        order: { orderNumber: 'JE123', status: 'PENDING_PAYMENT' },
        payment: { enabled: false, keyId: '', orderId: '', amount: '', currency: 'INR' },
      },
    });
  });

  it('verifies the payment signature through the backend', () => {
    const payment = {
      razorpay_order_id: 'order_1',
      razorpay_payment_id: 'pay_1',
      razorpay_signature: 'sig_1',
    };
    service.verifyPayment(payment).subscribe((order) => expect(order.orderNumber).toBe('JE123'));
    const request = http.expectOne((req) => req.url.endsWith('/payments/verify'));
    expect(request.request.body).toEqual(payment);
    request.flush({ success: true, message: 'OK', data: { orderNumber: 'JE123' }, errors: {}, timestamp: '' });
  });

  it('requests a PDF invoice as a blob', () => {
    service.downloadInvoice('JE123').subscribe((blob) => expect(blob.size).toBeGreaterThan(0));
    const request = http.expectOne((req) => req.url.endsWith('/orders/JE123/invoice'));
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['pdf']));
  });
});
