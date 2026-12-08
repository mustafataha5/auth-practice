import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AuthFacade } from '../facades/auth.facade';
import { waitForAuthReady } from './auth-ready';

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthFacade);
  const router = inject(Router);

  return waitForAuthReady(auth).pipe(
    map(() => {
      if (!auth.isAuthenticated()) {
        return true;
      }

      return router.createUrlTree(['/dashboard']);
    }),
  );
};