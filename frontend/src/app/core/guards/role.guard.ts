import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthFacade } from '../facades/auth.facade';
import { waitForAuthReady } from './auth-ready';

export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthFacade);
  const router = inject(Router);

  const requiredRoles: unknown = route.data['roles'];

  return waitForAuthReady(auth).pipe(
    map(() => {
      if (!auth.isAuthenticated()) {
        return router.createUrlTree(['/login'], {
          queryParams: {
            returnUrl: state.url,
          },
        });
      }

      if (
        !Array.isArray(requiredRoles) ||
        requiredRoles.length === 0 ||
        !requiredRoles.every(
          role => typeof role === 'string',
        )
      ) {
        return router.createUrlTree(['/403']);
      }

      const hasRequiredRole = requiredRoles.some(
        role => auth.hasRole(role),
      );

      return hasRequiredRole
        ? true
        : router.createUrlTree(['/403']);
    }),
  );
};