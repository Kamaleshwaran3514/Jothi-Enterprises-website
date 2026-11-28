export interface PaymentInfo {
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  method: string | null;
  status: string;
  amount: number;
  signatureVerified: boolean;
  paidAt: string | null;
}

export interface OrderItemInfo {
  productName: string;
  variantName: string | null;
  sku: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface ShipmentInfo {
  carrier: string | null;
  trackingNumber: string | null;
  status: string;
  shippedAt: string | null;
  deliveredAt: string | null;
}

export interface RefundInfo {
  id: number;
  amount: number;
  reason: string | null;
  status: string;
  providerRefundId: string | null;
  createdAt: string;
}

export interface Order {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string;
  items: OrderItemInfo[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  tax: number;
  total: number;
  addressSnapshot: string;
  payment: PaymentInfo | null;
  shipment: ShipmentInfo | null;
  refunds: RefundInfo[];
  createdAt: string;
}

export interface OrderSummary {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  itemCount: number;
  productNames: string;
  createdAt: string;
}

export interface RazorpayCheckout {
  enabled: boolean;
  keyId: string;
  orderId: string;
  amount: string;
  currency: string;
}

export interface CreateOrderResult {
  order: Order;
  payment: RazorpayCheckout;
}

export interface RazorpayPaymentResult {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
