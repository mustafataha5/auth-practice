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

export const refreshInterceptor: HttpInterceptorFn = (
  req,
  next,
) => {
  const authStore = inject(AuthStore);
  const refreshService = inject(TokenRefreshService);
  const lifecycle = inject(AuthLifecycleService);
  const authTabService = inject(AuthTabService);

  const apiUrl = environment.apiUrl.replace(/\/+$/, '');
  const requestUrl = req.url.split('?')[0];

  const protectedEndpoints = [
    `${apiUrl}/auth/me`,
    `${apiUrl}/users/me/roles`,
    `${apiUrl}/admin/users`,
    `${apiUrl}/admin/stats`,
  ];

  // Only retry explicitly supported protected GET requests.
  if (
    req.method !== 'GET' ||
    !protectedEndpoints.includes(requestUrl)
  ) {
    return next(req);
  }

  return defer(() => {
    // Validate the shared session before sending the request.
    authTabService.assertCurrentSession();

    const originalToken = authStore.accessToken();
    const generation = lifecycle.generation();

    // Validate both local and cross-tab session state.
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
        // Reject errors belonging to a previous session.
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

        // Another request may have already refreshed the token.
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

      // Validate failures from retried requests as well.
      catchError((error: unknown) => {
        assertSession();

        return throwError(() => error);
      }),
    );
  });
};