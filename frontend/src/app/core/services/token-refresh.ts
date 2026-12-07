import { inject, Injectable } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  map,
  shareReplay,
  tap,
  throwError,
} from 'rxjs';

import { AuthService } from './auth.service';
import { AuthStore } from '../stores/auth.store';

@Injectable({
  providedIn: 'root',
})
export class TokenRefreshService {
  private readonly authService = inject(AuthService);
  private readonly authStore = inject(AuthStore);

  private refreshRequest$: Observable<string> | null = null;

  refreshAccessToken(): Observable<string> {
    if (this.refreshRequest$) {
      return this.refreshRequest$;
    }

    this.refreshRequest$ = this.authService.refresh().pipe(
      map(response => response.access_token),

      tap(token => {
        this.authStore.setAccessToken(token);
      }),

      catchError(error => {
        this.authStore.clearSession();
        return throwError(() => error);
      }),

      finalize(() => {
        this.refreshRequest$ = null;
      }),

      shareReplay({
        bufferSize: 1,
        refCount: false,
      }),
    );

    return this.refreshRequest$;
  }
}