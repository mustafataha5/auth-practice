import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import {
  firstValueFrom,
  Observable,
} from 'rxjs';

import { vi } from 'vitest';

import { AuthFacade } from '../facades/auth.facade';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';
import { roleGuard } from './role.guard';

describe('Authentication and authorization guards', () => {
  let router: Router;

  const isInitialized = signal(true);
  const isLoading = signal(false);
  const isBusy = signal(false);
  const isAuthenticated = signal(false);

  const roles = signal<string[]>([]);

  const hasRole = vi.fn(
    (role: string) => roles().includes(
      role.toLowerCase(),
    ),
  );

  beforeEach(() => {
    isInitialized.set(true);
    isLoading.set(false);
    isBusy.set(false);
    isAuthenticated.set(false);
    roles.set([]);

    hasRole.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthFacade,
          useValue: {
            isInitialized,
            isLoading,
            isBusy,
            isAuthenticated,
            hasRole,
          },
        },
      ],
    });

    router = TestBed.inject(Router);
  });

  function executeGuard(
    guard: CanActivateFn,
    url = '/dashboard',
    data: Record<string, unknown> = {},
  ): Observable<boolean | UrlTree> {
    const route = {
      data,
    } as ActivatedRouteSnapshot;

    const state = {
      url,
    } as RouterStateSnapshot;

    return TestBed.runInInjectionContext(
      () => guard(
        route,
        state,
      ) as Observable<boolean | UrlTree>,
    );
  }

  function expectRedirect(
    result: boolean | UrlTree,
    expectedUrl: string,
  ): void {
    expect(result).toBeInstanceOf(UrlTree);

    expect(
      router.serializeUrl(result as UrlTree),
    ).toBe(expectedUrl);
  }

  // Authentication guard

  describe('authGuard', () => {
    it('allows authenticated users', async () => {
      isAuthenticated.set(true);

      const result = await firstValueFrom(
        executeGuard(authGuard),
      );

      expect(result).toBe(true);
    });

    it('redirects unauthenticated users to login', async () => {
      const result = await firstValueFrom(
        executeGuard(authGuard),
      );

      expectRedirect(
        result,
        '/login?returnUrl=%2Fdashboard',
      );
    });

    it('preserves the requested protected route', async () => {
      const result = await firstValueFrom(
        executeGuard(authGuard, '/profile'),
      );

      expectRedirect(
        result,
        '/login?returnUrl=%2Fprofile',
      );
    });
  });

  // Guest guard

  describe('guestGuard', () => {
    it('allows unauthenticated users', async () => {
      const result = await firstValueFrom(
        executeGuard(guestGuard, '/login'),
      );

      expect(result).toBe(true);
    });

    it('redirects authenticated users to dashboard', async () => {
      isAuthenticated.set(true);

      const result = await firstValueFrom(
        executeGuard(guestGuard, '/login'),
      );

      expectRedirect(result, '/dashboard');
    });

    it('prevents authenticated users from accessing registration', async () => {
      isAuthenticated.set(true);

      const result = await firstValueFrom(
        executeGuard(guestGuard, '/register'),
      );

      expectRedirect(result, '/dashboard');
    });
  });

  // Role guard

  describe('roleGuard', () => {
    it('allows users with the required role', async () => {
      isAuthenticated.set(true);
      roles.set(['admin']);

      const result = await firstValueFrom(
        executeGuard(roleGuard, '/admin', {
          roles: ['admin'],
        }),
      );

      expect(result).toBe(true);
    });

    it('denies users without the required role', async () => {
      isAuthenticated.set(true);
      roles.set(['user']);

      const result = await firstValueFrom(
        executeGuard(roleGuard, '/admin', {
          roles: ['admin'],
        }),
      );

      expectRedirect(result, '/403');
    });

    it('redirects unauthenticated users to login', async () => {
      const result = await firstValueFrom(
        executeGuard(roleGuard, '/admin', {
          roles: ['admin'],
        }),
      );

      expectRedirect(
        result,
        '/login?returnUrl=%2Fadmin',
      );

      expect(hasRole).not.toHaveBeenCalled();
    });

    it('allows users matching any required role', async () => {
      isAuthenticated.set(true);
      roles.set(['admin']);

      const result = await firstValueFrom(
        executeGuard(roleGuard, '/admin', {
          roles: ['manager', 'admin'],
        }),
      );

      expect(result).toBe(true);
    });

    it('denies access when role configuration is missing', async () => {
      isAuthenticated.set(true);
      roles.set(['admin']);

      const result = await firstValueFrom(
        executeGuard(roleGuard, '/admin'),
      );

      expectRedirect(result, '/403');
      expect(hasRole).not.toHaveBeenCalled();
    });

    it('denies access when required roles are empty', async () => {
      isAuthenticated.set(true);

      const result = await firstValueFrom(
        executeGuard(roleGuard, '/admin', {
          roles: [],
        }),
      );

      expectRedirect(result, '/403');
    });

    it('denies access when required roles are not an array', async () => {
      isAuthenticated.set(true);

      const result = await firstValueFrom(
        executeGuard(roleGuard, '/admin', {
          roles: 'admin',
        }),
      );

      expectRedirect(result, '/403');
    });

    it('denies access when role configuration contains invalid values', async () => {
      isAuthenticated.set(true);
      roles.set(['admin']);

      const result = await firstValueFrom(
        executeGuard(roleGuard, '/admin', {
          roles: ['admin', 123],
        }),
      );

      expectRedirect(result, '/403');
      expect(hasRole).not.toHaveBeenCalled();
    });
  });

  // Authentication readiness

  describe('Authentication readiness', () => {
    it.each([
      'initializing',
      'loading',
      'busy',
    ] as const)(
      'waits while authentication is %s',
      async condition => {
        if (condition === 'initializing') {
          isInitialized.set(false);
        }

        if (condition === 'loading') {
          isLoading.set(true);
        }

        if (condition === 'busy') {
          isBusy.set(true);
        }

        const next = vi.fn();
        const complete = vi.fn();

        const subscription = executeGuard(
          authGuard,
        ).subscribe({
          next,
          complete,
        });

        try {
          TestBed.tick();

          expect(next).not.toHaveBeenCalled();

          isAuthenticated.set(true);
          isInitialized.set(true);
          isLoading.set(false);
          isBusy.set(false);

          TestBed.tick();

          expect(next).toHaveBeenCalledTimes(1);
          expect(next).toHaveBeenCalledWith(true);
          expect(complete).toHaveBeenCalledTimes(1);
        } finally {
          subscription.unsubscribe();
        }
      },
    );
  });
});