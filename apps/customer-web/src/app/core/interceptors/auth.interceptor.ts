import { HttpInterceptorFn } from '@angular/common/http';

/** Attaches the customer JWT to every same-origin API request. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = localStorage.getItem('jothi_customer_token');
  if (!token) {
    return next(request);
  }
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
