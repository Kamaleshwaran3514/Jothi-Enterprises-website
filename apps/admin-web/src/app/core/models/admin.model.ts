export interface Dashboard {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockItems: number;
  pendingPayments: number;
  recentOrders: Array<{ orderNumber: string; status: string; paymentStatus: string; total: number }>;
}

export interface AdminProduct {
  id: number;
  variantId: number | null;
  name: string;
  slug: string;
  price: number;
  categoryName: string | null;
  imageUrl: string | null;
  active: boolean;
  featured: boolean;
  newArrival: boolean;
  stock: number;
}

export interface ProductDetail {
  slug: string;
  name: string;
  shortDescription: string | null;
  description: string | null;
  brand: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  categorySlug: string | null;
  featured: boolean;
  newArrival: boolean;
}

export interface ProductRequest {
  name: string;
  slug: string;
  categoryId: number | null;
  shortDescription: string;
  description: string;
  brand: string;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string;
  featured: boolean;
  newArrival: boolean;
  active: boolean;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
}

export interface AdminNotification {
  id: number;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface WeeklyReport {
  orders: number;
  cancelled: number;
  newCustomers: number;
  lowStock: number;
  from: string;
  to: string;
}

export interface AdminOrder {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  items: Array<{ productName: string; sku: string; quantity: number; lineTotal: number; imageUrl?: string | null }>;
  shipment: { carrier: string | null; trackingNumber: string | null; status: string } | null;
  refunds: Array<{ id: number; status: string; amount: number }>;
  createdAt: string;
}

export interface AdminCustomer {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  enabled: boolean;
  locked: boolean;
  roles: string[];
  orderCount: number;
  createdAt: string;
}

export interface AdminCoupon {
  id: number;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
}

export interface AdminInventory {
  variantId: number;
  sku: string;
  productName: string;
  variantName: string;
  price: number;
  available: number;
  reserved: number;
  onHand: number;
  lowStockThreshold: number;
  lowStock: boolean;
}

export interface AdminPayment {
  id: number;
  orderNumber: string;
  provider: string;
  method: string | null;
  status: string;
  amount: number;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  signatureVerified: boolean;
  paidAt: string | null;
  createdAt: string;
}

export interface AdminRefund {
  id: number;
  orderNumber: string;
  amount: number;
  reason: string | null;
  status: string;
  providerRefundId: string | null;
  createdAt: string;
}

export interface AdminReport {
  revenue: number;
  totalOrders: number;
  paidOrders: number;
  pendingOrders: number;
  codOrders: number;
  cancelledOrders: number;
  totalCustomers: number;
  lowStockItems: number;
  topProducts: Array<{ name: string; sku: string; unitsSold: number; revenue: number }>;
}

export interface CategoryRequest {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  active: boolean;
  sortOrder: number;
}

export interface AdminReview {
  id: number;
  productName: string;
  userEmail: string;
  rating: number;
  title: string | null;
  comment: string | null;
  approved: boolean;
  createdAt: string;
}

export interface AdminAccount {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  roles: string[];
  enabled: boolean;
}

export interface CreateAdminRequest {
  fullName: string;
  email: string;
  mobile: string;
  superAdmin: boolean;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
