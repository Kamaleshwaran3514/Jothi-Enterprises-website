export interface Address {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  defaultAddress: boolean;
}

export interface AddressRequest {
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  defaultAddress: boolean;
}

export interface CartItem {
  variantId: number;
  productSlug: string;
  productName: string;
  variantName: string;
  sku: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableQuantity: number;
}

export interface Cart {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  couponCode: string | null;
  discount: number;
  deliveryCharge: number;
  tax: number;
  total: number;
}

export interface WishlistItem {
  productId: number;
  slug: string;
  name: string;
  shortDescription: string;
  imageUrl: string;
  price: number;
  categoryName: string | null;
  inStock: boolean;
}

export interface CouponResult {
  code: string;
  description: string;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  tax: number;
  total: number;
  applied: boolean;
}

export interface CheckoutSummary {
  items: CartItem[];
  address: Address;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  tax: number;
  total: number;
  couponCode: string | null;
  paymentStage: string;
}
