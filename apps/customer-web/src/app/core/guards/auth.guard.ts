import { inject, Injector } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { from, map, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Identity is always confirmed by the backend; localStorage is never proof of authentication. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const injector = inject(Injector);
  const router = inject(Router);
  // Firebase is loaded on demand so its SDK stays out of the initial bundle.
  const restore = (async () => {
    const { FirebaseAuthService } = await import('../services/firebase-auth.service');
    return injector.get(FirebaseAuthService).restoreSession();
  })();
  return from(restore).pipe(
    switchMap(() => auth.verifySession()),
    map((valid) => valid ? true : router.createUrlTree(['/login'])),
  );
};
