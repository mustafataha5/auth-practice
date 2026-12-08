import {
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';

import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';

export const errorInterceptor: HttpInterceptorFn = (
  request,
  next,
) => {
  return next(request).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        !environment.production
      ) {
        console.warn('[HTTP Error]', {
          method: request.method,
          status: error.status,
        });
      }

      return throwError(() => error);
    }),
  );
};