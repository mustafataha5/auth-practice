import { inject, Injectable } from '@angular/core';

import {
  Observable,
  ReplaySubject,
  catchError,
  defer,
  finalize,
  map,
  of,
  share,
  tap,
  throwError,
} from 'rxjs';

import { AuthService } from './auth.service';
import { AuthLifecycleService } from './auth-lifecycle.service';
import { AuthStore } from '../stores/auth.store';
import { AuthTabService } from './auth-tab';

@Injectable({
  providedIn: 'root',
})
export class TokenRefreshService {
  private readonly authService = inject(AuthService);
  private readonly authStore = inject(AuthStore);
  private readonly lifecycle = inject(AuthLifecycleService);
  private readonly authTabService = inject(AuthTabService);

  private refreshRequest$: Observable<string> | null = null;

  refreshAccessToken(
    duringInitialization = false,
  ): Observable<string> {
    return defer(() => {
      // Validate the shared browser session.
      this.authTabService.assertCurrentSession();

      if (
        this.lifecycle.busy() &&
        !duringInitialization
      ) {
        return throwError(
          () => new Error('Authentication operation in progress'),
        );
      }

      // Reuse an existing refresh request in this tab.
      if (this.refreshRequest$) {
        return this.refreshRequest$;
      }

      const generation = this.lifecycle.generation();

      this.refreshRequest$ = this.authTabService
        .runExclusive(() => {
          this.authTabService.assertCurrentSession();

          if (!this.lifecycle.isCurrent(generation)) {
            throw new Error('Stale refresh operation');
          }

          if (this.authTabService.pendingLogout) {
            throw new Error('Logout awaiting confirmation');
          }

          return this.authService.refresh();
        })
        .pipe(
          map(response => response.access_token),

          tap(token => {
            // Revalidate after the cross-tab lock is released.
            this.authTabService.assertCurrentSession();

            if (!this.lifecycle.isCurrent(generation)) {
              throw new Error('Stale refresh response');
            }

            this.authStore.setAccessToken(token);
          }),

          catchError(error => {
            // Detect session changes before clearing local state.
            this.authTabService.assertCurrentSession();

            if (this.lifecycle.isCurrent(generation)) {
              this.lifecycle.invalidate();
              this.authStore.clearSession();
            }

            return throwError(() => error);
          }),

          finalize(() => {
            this.refreshRequest$ = null;
          }),

          share({
            connector: () => new ReplaySubject<string>(1),
            resetOnError: false,
            resetOnComplete: false,
            resetOnRefCountZero: false,
          }),
        );

      return this.refreshRequest$;
    });
  }

  waitForRefresh(): Observable<void> {
    return defer(() => {
      if (!this.refreshRequest$) {
        return of(undefined);
      }

      return this.refreshRequest$.pipe(
        map(() => undefined),
        catchError(() => of(undefined)),
      );
    });
  }
}