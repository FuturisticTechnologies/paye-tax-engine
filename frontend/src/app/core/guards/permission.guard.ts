import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

/**
 * Route guard that requires every permission listed in `route.data.permissions`.
 * Unauthenticated users go to login; authenticated users without access go home.
 */
export const permissionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const required = (route.data?.['permissions'] as string[] | undefined) ?? [];
  return required.every((code) => auth.hasPermission(code)) ? true : router.createUrlTree(['/']);
};
