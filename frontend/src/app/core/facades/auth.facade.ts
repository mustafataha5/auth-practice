import { inject, Injectable } from '@angular/core';

import {
  Observable,
  ReplaySubject,
  catchError,
  defer,
  finalize,
  forkJoin,
  map,
  of,
  share,
  switchMap,
  tap,
  throwError,
} from 'rxjs';

import { AuthService } from '../services/auth.service';
import { AuthStore } from '../stores/auth.store';
import { AuthLifecycleService } from '../services/auth-lifecycle.service';
import { TokenRefreshService } from '../services/token-refresh';
import { AuthTabService } from '../services/auth-tab';

import {
  LoginRequest,
  UserRegister,
} from '../models/auth.model';

import { UserResponse } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class AuthFacade {
  // Dependencies
  private readonly authService = inject(AuthService);
  private readonly authStore = inject(AuthStore);
  private readonly tokenRefreshService = inject(TokenRefreshService);
  private readonly lifecycle = inject(AuthLifecycleService);
  private readonly authTabService = inject(AuthTabService);

  private initializationRequest$: Observable<void> | null = null;

  // Public read-only authentication state
  readonly user = this.authStore.user;
  readonly roles = this.authStore.roles;
  readonly status = this.authStore.status;

  readonly isAuthenticated = this.authStore.isAuthenticated;
  readonly isAdmin = this.authStore.isAdmin;
  readonly isLoading = this.authStore.isLoading;
  readonly isInitialized = this.authStore.isInitialized;
  readonly isBusy = this.lifecycle.busy;

  // Registration
  register(data: UserRegister): Observable<UserResponse> {
    return this.authService.register(data);
  }

  // Login
  login(data: LoginRequest): Observable<void> {
    return this.lifecycle.runExclusive(() => {
      this.authTabService.assertCurrentSession();

      this.lifecycle.invalidate();

      const generation = this.lifecycle.generation();

      this.authStore.clearSession();
      this.authStore.setStatus('loading');

      return this.tokenRefreshService.waitForRefresh().pipe(
        switchMap(() =>
          this.authTabService.runExclusive(() => {
            this.assertSession(generation);

            this.authTabService.publishSessionChange();

            return this.authService.login(data).pipe(
              switchMap(response => {
                this.assertSession(generation);

                return this.loadSession(
                  response.access_token,
                  generation,
                );
              }),
            );
          }),
        ),

        catchError(error => {
          this.clearSessionIfCurrent(generation);

          return throwError(() => error);
        }),
      );
    });
  }

  // Logout
  logout(): Observable<void> {
    return this.lifecycle.runExclusive(() => {
      this.authTabService.assertCurrentSession();

      this.lifecycle.invalidate();

      const generation = this.lifecycle.generation();

      this.authStore.clearSession();
      this.authStore.setStatus('loading');

      return this.tokenRefreshService.waitForRefresh().pipe(
        switchMap(() =>
          this.authTabService.runExclusive(() => {
            this.assertSession(generation);

            this.authTabService.publishSessionChange();

            return this.authService.logout();
          }),
        ),

        tap(() => {
          this.assertSession(generation);
          this.authStore.clearSession();
        }),

        map(() => undefined),

        catchError(error => {
          this.clearSessionIfCurrent(generation);

          return throwError(() => error);
        }),
      );
    });
  }

  // Restore session during application startup

  // Restore session during application startup
  initialize(): Observable<void> {
    return defer(() => {
      // Share an initialization operation that is already running.
      if (this.initializationRequest$) {
        return this.initializationRequest$;
      }

      // Avoid restoring an already initialized session.
      if (this.authStore.isInitialized()) {
        return of(undefined);
      }

      const generation = this.lifecycle.generation();

      this.initializationRequest$ = this.lifecycle
        .runExclusive(() => {
          return defer(() =>
            this.tokenRefreshService.refreshAccessToken(true),
          ).pipe(
            switchMap(accessToken => {
              this.assertSession(generation);

              return this.loadSession(
                accessToken,
                generation,
              );
            }),

            catchError(() => {
              // Never allow an outdated initialization
              // operation to clear a newer session.
              this.clearSessionIfCurrent(generation);

              return of(undefined);
            }),
          );
        })
        .pipe(
          finalize(() => {
            this.initializationRequest$ = null;
          }),

          share({
            connector: () => new ReplaySubject<void>(1),
            resetOnError: false,
            resetOnComplete: false,
            resetOnRefCountZero: false,
          }),
        );

      return this.initializationRequest$;
    });
  }


  // Check user role
  hasRole(role: string): boolean {
    return this.authStore.hasRole(role);
  }

  // Load authenticated user profile and roles
  private loadSession(
    accessToken: string,
    generation: number,
  ): Observable<void> {
    return defer(() => {
      this.assertSession(generation);

      this.authStore.setAccessToken(accessToken);

      return forkJoin({
        user: this.authService.me(),
        userRoles: this.authService.getRoles(),
      }).pipe(
        tap(({ user, userRoles }) => {
          this.assertSession(generation);

          const currentToken = this.authStore.accessToken();

          if (
            !currentToken ||
            !user.is_active ||
            user.id !== userRoles.user_id
          ) {
            throw new Error('Invalid authentication session');
          }

          this.authStore.setSession(
            currentToken,
            user,
            userRoles.roles,
          );
        }),

        map(() => undefined),
      );
    });
  }

  // Validate local and cross-tab session state
  private assertSession(generation: number): void {
    this.authTabService.assertCurrentSession();

    if (!this.lifecycle.isCurrent(generation)) {
      throw new Error('Authentication session changed');
    }
  }

  // Prevent outdated operations from clearing newer sessions
  private clearSessionIfCurrent(generation: number): void {
    if (this.lifecycle.isCurrent(generation)) {
      this.lifecycle.invalidate();
      this.authStore.clearSession();
    }
  }
}