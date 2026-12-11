
import { DOCUMENT } from '@angular/common';

import {
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';

import { inject } from '@angular/core';

import {
  catchError,
  defer,
  map,
  switchMap,
  throwError,
} from 'rxjs';

import { environment } from '../../../environments/environment';

import { AuthStore } from '../stores/auth.store';
import { TokenRefreshService } from '../services/token-refresh';
import { AuthLifecycleService } from '../services/auth-lifecycle.service';
import { AuthTabService } from '../services/auth-tab';

import { getApiRelativePath } from '../utils/api-url.util';

const protectedEndpoints = new Set([
  '/auth/me',
  '/users/me/roles',
  '/admin/users',
  '/admin/stats',
]);

export const refreshInterceptor: HttpInterceptorFn = (
  req,
  next,
) => {
  const authStore = inject(AuthStore);
  const refreshService = inject(TokenRefreshService);
  const lifecycle = inject(AuthLifecycleService);
  const authTabService = inject(AuthTabService);
  const document = inject(DOCUMENT);

  const apiPath = getApiRelativePath(
    req.url,
    environment.apiUrl,
    document.baseURI,
  );

  // Only retry explicitly supported protected GET requests.
  if (
    req.method !== 'GET' ||
    apiPath === null ||
    !protectedEndpoints.has(apiPath)
  ) {
    return next(req);
  }

  return defer(() => {
    authTabService.assertCurrentSession();

    const originalToken = authStore.accessToken();
    const generation = lifecycle.generation();

    const assertSession = (): void => {
      authTabService.assertCurrentSession();

      if (!lifecycle.isCurrent(generation)) {
        throw new Error('Authentication session changed');
      }
    };

    const retryRequest = (token: string) => {
      return defer(() => {
        assertSession();

        if (
          lifecycle.busy() ||
          authStore.accessToken() !== token
        ) {
          return throwError(
            () => new Error('Authentication session changed'),
          );
        }

        return next(
          req.clone({
            setHeaders: {
              Authorization: `Bearer ${token}`,
            },
          }),
        );
      });
    };

    return next(req).pipe(
      catchError((error: unknown) => {
        assertSession();

        if (
          !(error instanceof HttpErrorResponse) ||
          error.status !== 401 ||
          !originalToken ||
          lifecycle.busy()
        ) {
          return throwError(() => error);
        }

        const currentToken = authStore.accessToken();

        if (!currentToken) {
          return throwError(() => error);
        }

        // Another request may already have refreshed the token.
        if (currentToken !== originalToken) {
          return retryRequest(currentToken);
        }

        // Otherwise perform a coordinated refresh.
        return refreshService.refreshAccessToken().pipe(
          switchMap(token => retryRequest(token)),
        );
      }),

      // Reject successful responses from outdated sessions.
      map(event => {
        assertSession();

        return event;
      }),

      // Validate failures from retried requests.
      catchError((error: unknown) => {
        assertSession();

        return throwError(() => error);
      }),
    );
  });
};
