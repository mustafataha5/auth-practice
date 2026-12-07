import { inject, Injectable } from '@angular/core';
import { AuthLifecycleService } from '../services/auth-lifecycle.service';
import {
  Observable,
  catchError,
  defer,
  forkJoin,
  map,
  of,
  switchMap,
  tap,
  throwError,
} from 'rxjs';

import { AuthService } from '../services/auth.service';
import { AuthStore } from '../stores/auth.store';

import {
  LoginRequest,
  UserRegister,
} from '../models/auth.model';
import { UserResponse } from '../models/user.model';
import { TokenRefreshService } from '../services/token-refresh';

@Injectable({
  providedIn: 'root',
})
export class AuthFacade {
  private readonly authService = inject(AuthService);
  private readonly authStore = inject(AuthStore);
  private readonly tokenRefreshService = inject(TokenRefreshService);

  private readonly lifecycle = inject(AuthLifecycleService);

  readonly isBusy = this.lifecycle.busy;

  // Public read-only authentication state
  readonly user = this.authStore.user;
  readonly roles = this.authStore.roles;
  readonly status = this.authStore.status;

  readonly isAuthenticated = this.authStore.isAuthenticated;
  readonly isAdmin = this.authStore.isAdmin;
  readonly isLoading = this.authStore.isLoading;
  readonly isInitialized = this.authStore.isInitialized;

  // Registration
  register(data: UserRegister): Observable<UserResponse> {
    return this.authService.register(data);
  }




  // Login
  login(data: LoginRequest): Observable<void> {
    return this.lifecycle.runExclusive(() => {
      this.lifecycle.invalidate();

      this.authStore.clearSession();
      this.authStore.setStatus('loading');

      return this.tokenRefreshService.waitForRefresh().pipe(
        switchMap(() => this.authService.login(data)),

        switchMap(response =>
          this.loadSession(response.access_token),
        ),

        catchError(error => {
          this.authStore.clearSession();
          return throwError(() => error);
        }),
      );
    });
  }

  // Logout
  logout(): Observable<void> {
    return this.lifecycle.runExclusive(() => {
      this.lifecycle.invalidate();

      this.authStore.clearSession();
      this.authStore.setStatus('loading');

      return this.tokenRefreshService.waitForRefresh().pipe(
        switchMap(() => this.authService.logout()),

        tap(() => this.authStore.clearSession()),

        map(() => undefined),

        catchError(error => {
          this.authStore.clearSession();
          return throwError(() => error);
        }),
      );
    });
  }


  initialize(): Observable<void> {
    return defer(() => {
      if (this.authStore.isInitialized()) {
        return of(undefined);
      }

      return this.lifecycle.runExclusive(() =>
        this.tokenRefreshService.refreshAccessToken(true).pipe(
          switchMap(accessToken =>
            this.loadSession(accessToken),
          ),

          catchError(() => {
            this.authStore.clearSession();
            return of(undefined);
          }),
        ),
      );
    });
  }
  // Check user role
  hasRole(role: string): boolean {
    return this.authStore.hasRole(role);
  }

  // Load user profile and roles
  private loadSession(accessToken: string): Observable<void> {
    this.authStore.setAccessToken(accessToken);

    return forkJoin({
      user: this.authService.me(),
      userRoles: this.authService.getRoles(),
    }).pipe(
      tap(({ user, userRoles }) => {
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
  }
}