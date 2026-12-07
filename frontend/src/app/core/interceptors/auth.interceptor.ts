import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthStore } from '../stores/auth.store';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);

  const apiUrl = environment.apiUrl.replace(/\/$/, '');

  // Only intercept requests to our backend API
  if (!req.url.startsWith(`${apiUrl}/`)) {
    return next(req);
  }

  const publicEndpoints = [
    `${apiUrl}/auth/register`,
    `${apiUrl}/auth/login`,
    `${apiUrl}/auth/refresh`,
    `${apiUrl}/auth/logout`,
  ];

  // Exclude public and cookie-based authentication endpoints
  if (publicEndpoints.includes(req.url.split('?')[0])) {
    return next(req);
  }

  const accessToken = authStore.accessToken();

  // Continue without modification if no access token exists
  if (!accessToken) {
    return next(req);
  }

  // Attach the JWT access token
  const authRequest = req.clone({
    setHeaders: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return next(authRequest);
};