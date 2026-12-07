import {
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';

import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthStore } from '../stores/auth.store';
import { TokenRefreshService } from '../services/token-refresh';

export const refreshInterceptor: HttpInterceptorFn = (
  req,
  next,
) => {
  const authStore = inject(AuthStore);
  const refreshService = inject(TokenRefreshService);

  const apiUrl = environment.apiUrl.replace(/\/$/, '');
  const requestUrl = req.url.split('?')[0];

  const protectedEndpoints = [
    `${apiUrl}/auth/me`,
    `${apiUrl}/users/me/roles`,
    `${apiUrl}/admin/users`,
    `${apiUrl}/admin/stats`,
  ];

  if (
    req.method !== 'GET' ||
    !protectedEndpoints.includes(requestUrl)
  ) {
    return next(req);
  }

  const originalToken = authStore.accessToken();

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !originalToken) {
        return throwError(() => error);
      }

      const currentToken = authStore.accessToken();

      if (!currentToken) {
        return throwError(() => error);
      }

      // Another request may have already refreshed the token.
      if (currentToken !== originalToken) {
        return next(
          req.clone({
            setHeaders: {
              Authorization: `Bearer ${currentToken}`,
            },
          }),
        );
      }

      return refreshService.refreshAccessToken().pipe(
        switchMap(newToken =>
          next(
            req.clone({
              setHeaders: {
                Authorization: `Bearer ${newToken}`,
              },
            }),
          ),
        ),
      );
    }),
  );
};