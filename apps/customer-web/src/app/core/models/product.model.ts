export interface Product {
  id: number;
  slug: string;
  name: string;
  shortDescription: string;
  price: number;
  compareAtPrice?: number | null;
  imageUrl: string;
  categorySlug?: string | null;
  categoryName?: string | null;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  featured: boolean;
  newArrival: boolean;
}

export interface ProductImage {
  url: string;
  altText: string;
  sortOrder: number;
  primary: boolean;
}

export interface ProductVariant {
  id: number;
  sku: string;
  name: string;
  price: number;
  compareAtPrice?: number | null;
  availableQuantity: number;
}

export interface ProductDetail extends Product {
  description: string;
  brand: string;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface CategoryTile {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  productCount: number;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}
