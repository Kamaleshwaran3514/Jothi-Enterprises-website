import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AdminAuthService } from '../services/admin-auth.service';

/** Second gate after adminGuard: only a super admin may provision other administrators. */
export const superAdminGuard: CanActivateFn = () => {
  const auth = inject(AdminAuthService);
  const router = inject(Router);

  return auth.verifySession().pipe(
    map((valid) => {
      const allowed = valid && (auth.session()?.roles.includes('ROLE_SUPER_ADMIN') ?? false);
      return allowed ? true : router.createUrlTree(['/dashboard']);
    }),
  );
};
