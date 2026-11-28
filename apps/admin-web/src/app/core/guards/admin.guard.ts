import { inject, Injector } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { from, map, of, switchMap } from 'rxjs';
import { AdminAuthService } from '../services/admin-auth.service';

/**
 * Server-verified RBAC check; the client guard is only a UX aid.
 *
 * An existing admin session wins. Firebase restore is only attempted when there is no usable
 * admin session, so a signed-in Firebase customer can never replace an admin's session.
 */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AdminAuthService);
  const injector = inject(Injector);
  const router = inject(Router);

  return auth.verifySession().pipe(
    switchMap((valid) => {
      if (valid) return of(true);
      return from(restoreFirebaseSession(injector)).pipe(
        switchMap(() => auth.verifySession()),
      );
    }),
    map((valid) => (valid ? true : router.createUrlTree(['/login']))),
  );
};

async function restoreFirebaseSession(injector: Injector): Promise<void> {
  const { FirebaseAuthService } = await import('../services/firebase-auth.service');
  await injector.get(FirebaseAuthService).restoreSession();
}
