import { Injectable } from '@angular/core';
import { RazorpayCheckout, RazorpayPaymentResult } from '../models/order.model';

interface RazorpayOptions {
  key: string;
  amount: string;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayPaymentResult) => void;
  theme: { color: string };
  method?: {
    upi?: boolean;
    card?: boolean;
    netbanking?: boolean;
    wallet?: boolean;
  };
  prefill?: { name?: string; email?: string; contact?: string };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open(): void };
  }
}

/** Loads the official Razorpay Checkout script only when real keys are configured. */
@Injectable({ providedIn: 'root' })
export class RazorpayService {
  private readonly scriptUrl = 'https://checkout.razorpay.com/v1/checkout.js';

  private load(): Promise<void> {
    if (window.Razorpay) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = this.scriptUrl;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load the payment provider script'));
      document.head.appendChild(script);
    });
  }

  async open(checkout: RazorpayCheckout, handler: (result: RazorpayPaymentResult) => void): Promise<void> {
    if (!checkout.enabled || !checkout.keyId || !checkout.orderId) {
      throw new Error('Razorpay is not configured');
    }
    await this.load();
    if (!window.Razorpay) {
      throw new Error('Razorpay Checkout is unavailable');
    }
    const options: RazorpayOptions = {
      key: checkout.keyId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: 'Jothi Enterprises',
      description: 'Herbal & natural products',
      order_id: checkout.orderId,
      handler,
      theme: { color: '#174D35' },
      // Explicitly allow UPI (Google Pay / PhonePe / Paytm) alongside cards and netbanking.
      // Whether GPay is displayed is decided by Razorpay's account settings and the device.
      method: { upi: true, card: true, netbanking: true, wallet: true },
    };
    new window.Razorpay(options).open();
  }
}

export {};
