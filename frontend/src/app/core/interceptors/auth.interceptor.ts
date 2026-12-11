
import { DOCUMENT } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthStore } from '../stores/auth.store';
import { environment } from '../../../environments/environment';
import { getApiRelativePath } from '../utils/api-url.util';

const publicEndpoints = new Set([
  '/auth/register',
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
]);

export const authInterceptor: HttpInterceptorFn = (
  req,
  next,
) => {
  const authStore = inject(AuthStore);
  const document = inject(DOCUMENT);

  const apiPath = getApiRelativePath(
    req.url,
    environment.apiUrl,
    document.baseURI,
  );

  // Never attach the application token outside
  // the configured backend API.
  if (apiPath === null) {
    return next(req);
  }

  // Exclude public and cookie-based endpoints.
  if (publicEndpoints.has(apiPath)) {
    return next(req);
  }

  const accessToken = authStore.accessToken();

  if (!accessToken) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },
    }),
  );
};
