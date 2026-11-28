import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import {
  CategoryTile,
  PageResponse,
  Product,
  ProductDetail,
} from '../models/product.model';

export interface ProductQuery {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  size?: number;
  sort?: string;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/products`;

  search(query: ProductQuery = {}): Observable<PageResponse<Product>> {
    let params = new HttpParams()
      .set('page', query.page ?? 0)
      .set('size', query.size ?? 12)
      .set('sort', query.sort ?? 'newest');

    if (query.category) params = params.set('category', query.category);
    if (query.search) params = params.set('q', query.search);
    if (query.minPrice !== undefined) params = params.set('minPrice', query.minPrice);
    if (query.maxPrice !== undefined) params = params.set('maxPrice', query.maxPrice);

    return this.http
      .get<ApiResponse<PageResponse<Product>>>(this.baseUrl, { params })
      .pipe(map((response) => response.data));
  }

  getBySlug(slug: string): Observable<ProductDetail> {
    return this.http
      .get<ApiResponse<ProductDetail>>(`${this.baseUrl}/${slug}`)
      .pipe(map((response) => response.data));
  }

  getFeatured(): Observable<Product[]> {
    return this.list('featured');
  }

  getBestSellers(): Observable<Product[]> {
    return this.list('best-sellers');
  }

  getNewArrivals(): Observable<Product[]> {
    return this.list('new-arrivals');
  }

  addReview(slug: string, review: { rating: number; title: string; comment: string }): Observable<unknown> {
    return this.http.post<ApiResponse<unknown>>(`${this.baseUrl}/${slug}/reviews`, review)
      .pipe(map((response) => response.data));
  }

  getCategories(): Observable<CategoryTile[]> {
    return this.http
      .get<ApiResponse<CategoryTile[]>>(`${environment.apiBaseUrl}/categories`)
      .pipe(map((response) => response.data));
  }

  private list(endpoint: string): Observable<Product[]> {
    return this.http
      .get<ApiResponse<Product[]>>(`${this.baseUrl}/${endpoint}`)
      .pipe(map((response) => response.data));
  }
}
