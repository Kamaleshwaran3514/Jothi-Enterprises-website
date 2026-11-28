import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductService } from './product.service';
import { PageResponse, Product, ProductDetail } from '../models/product.model';

describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends filters as query parameters and unwraps the page', () => {
    const page: PageResponse<Product> = {
      content: [], page: 0, size: 12, totalElements: 0, totalPages: 0, first: true, last: true,
    };

    service.search({ category: 'powders', search: 'neem', minPrice: 100, sort: 'price-asc' })
      .subscribe((result) => expect(result.totalElements).toBe(0));

    const request = http.expectOne((req) => req.url.endsWith('/products'));
    expect(request.request.params.get('category')).toBe('powders');
    expect(request.request.params.get('q')).toBe('neem');
    expect(request.request.params.get('minPrice')).toBe('100');
    expect(request.request.params.get('sort')).toBe('price-asc');
    request.flush({ success: true, message: 'OK', data: page, errors: {}, timestamp: '' });
  });

  it('loads a product detail by slug', () => {
    const detail: ProductDetail = {
      id: 1, slug: 'tulsi-herbal-tea', name: 'Tulsi Herbal Tea',
      shortDescription: 'A soothing infusion', price: 199, imageUrl: '/brand/products/wheatgrass-drinking-gel.png',
      categorySlug: 'teas', categoryName: 'Teas', rating: 0, reviewCount: 0,
      inStock: true, featured: false, newArrival: true,
      description: 'Caffeine-free infusion', brand: 'Jothi Enterprises',
      images: [], variants: [],
    };

    service.getBySlug('tulsi-herbal-tea').subscribe((result) => expect(result.name).toBe('Tulsi Herbal Tea'));

    const request = http.expectOne((req) => req.url.endsWith('/products/tulsi-herbal-tea'));
    request.flush({ success: true, message: 'OK', data: detail, errors: {}, timestamp: '' });
  });
});
