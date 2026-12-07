import {
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';

import { inject } from '@angular/core';
import { map } from 'rxjs';
import { HttpEvent } from '@angular/common/http';
import {
  catchError,
  switchMap,
  throwError,
} from 'rxjs';

import { environment } from '../../../environments/environment';

import { AuthStore } from '../stores/auth.store';

import { TokenRefreshService } from '../services/token-refresh';

import { AuthLifecycleService } from '../services/auth-lifecycle.service';

export const refreshInterceptor: HttpInterceptorFn = (
  req,
  next,
) => {
  const authStore = inject(AuthStore);
  const refreshService = inject(TokenRefreshService);
  const lifecycle = inject(AuthLifecycleService);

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
  const generation = lifecycle.generation();

  const retryRequest = (token: string) => {
    if (
      !lifecycle.isCurrent(generation) ||
      lifecycle.busy()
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
  };

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (
        error.status !== 401 ||
        !originalToken ||
        lifecycle.busy() ||
        !lifecycle.isCurrent(generation)
      ) {
        return throwError(() => error);
      }

      const currentToken = authStore.accessToken();

      if (!currentToken) {
        return throwError(() => error);
      }

      if (currentToken !== originalToken) {
        return retryRequest(currentToken);
      }

      return refreshService.refreshAccessToken().pipe(
        switchMap(token => retryRequest(token)),
      );
    }),

    // Reject delayed responses from previous sessions.
    mapSessionResponse(lifecycle, generation),
  );
};




function mapSessionResponse(
  lifecycle: AuthLifecycleService,
  generation: number,
) {
  return map((event: HttpEvent<unknown>) => {
    if (!lifecycle.isCurrent(generation)) {
      throw new Error('Stale session response');
    }

    return event;
  });
}