
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import {
  Observable,
  Subject,
  defer,
  of,
  throwError,
  switchMap,
} from 'rxjs';

import { TokenRefreshService } from './token-refresh';
import { AuthService } from './auth.service';
import { AuthLifecycleService } from './auth-lifecycle.service';
import { AuthTabService } from './auth-tab';
import { AuthStore } from '../stores/auth.store';

import { TokenResponse } from '../models/auth.model';
import { UserResponse } from '../models/user.model';

const mockUser: UserResponse = {
  id: 'user-001',
  email: 'user@example.com',
  is_active: true,
  created_at: '2026-12-10T00:00:00Z',
};

const refreshedToken: TokenResponse = {
  access_token: 'refreshed-access-token',
  token_type: 'bearer',
  expires_in: 900,
};

describe('TokenRefreshService', () => {
  let service: TokenRefreshService;
  let store: AuthStore;
  let lifecycle: AuthLifecycleService;

  const authServiceMock = {
    refresh: vi.fn<() => Observable<TokenResponse>>(),
  };

  const authTabMock = {
    pendingLogout: null as string | null,
    assertCurrentSession: vi.fn(),

    runExclusive: vi.fn(
      <T>(operation: () => Observable<T>): Observable<T> =>
        defer(operation),
    ),
  };

  beforeEach(() => {
    authServiceMock.refresh.mockReset();

    authTabMock.pendingLogout = null;
    authTabMock.assertCurrentSession.mockReset();

    authTabMock.runExclusive.mockReset();
    authTabMock.runExclusive.mockImplementation(
      <T>(operation: () => Observable<T>): Observable<T> =>
        defer(operation),
    );

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
          provide: AuthTabService,
          useValue: authTabMock,
        },
      ],
    });

    service = TestBed.inject(TokenRefreshService);
    store = TestBed.inject(AuthStore);
    lifecycle = TestBed.inject(AuthLifecycleService);

    store.setSession(
      'original-access-token',
      mockUser,
      ['user'],
    );
  });

  it('blocks cookie refresh while waiting for logout confirmation', () => {
    authTabMock.pendingLogout = 'logout:test';
    const error = vi.fn();
    service.refreshAccessToken().subscribe({ error });
    expect(error).toHaveBeenCalledOnce();
    expect(authServiceMock.refresh).not.toHaveBeenCalled();
  });

  describe('Service initialization', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should defer refresh until subscription', () => {
      authServiceMock.refresh.mockReturnValue(
        of(refreshedToken),
      );

      const refresh$ = service.refreshAccessToken();

      expect(authServiceMock.refresh).not.toHaveBeenCalled();
      expect(authTabMock.runExclusive).not.toHaveBeenCalled();

      refresh$.subscribe();

      expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);
    });
  });

  describe('Successful refresh', () => {
    it('should return and store the refreshed token', () => {
      authServiceMock.refresh.mockReturnValue(
        of(refreshedToken),
      );

      const next = vi.fn();

      service.refreshAccessToken().subscribe(next);

      expect(next).toHaveBeenCalledWith(
        refreshedToken.access_token,
      );

      expect(store.accessToken()).toBe(
        refreshedToken.access_token,
      );

      expect(authTabMock.runExclusive).toHaveBeenCalledTimes(1);
    });

    it('should preserve the existing user and roles', () => {
      store.setSession(
        'original-access-token',
        mockUser,
        ['user', 'admin'],
      );

      authServiceMock.refresh.mockReturnValue(
        of(refreshedToken),
      );

      service.refreshAccessToken().subscribe();

      expect(store.user()).toEqual(mockUser);
      expect(store.roles()).toEqual(['user', 'admin']);
      expect(store.isAuthenticated()).toBe(true);
      expect(store.isAdmin()).toBe(true);
    });
  });

  describe('Concurrent refresh requests', () => {
    it('should deduplicate concurrent refresh operations', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      service.refreshAccessToken().subscribe();
      service.refreshAccessToken().subscribe();
      service.refreshAccessToken().subscribe();

      expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);
      expect(authTabMock.runExclusive).toHaveBeenCalledTimes(1);

      response$.next(refreshedToken);
      response$.complete();
    });

    it('should deliver the same token to all subscribers', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      const first = vi.fn();
      const second = vi.fn();
      const third = vi.fn();

      service.refreshAccessToken().subscribe(first);
      service.refreshAccessToken().subscribe(second);
      service.refreshAccessToken().subscribe(third);

      expect(first).not.toHaveBeenCalled();

      response$.next(refreshedToken);
      response$.complete();

      expect(first).toHaveBeenCalledExactlyOnceWith(
        refreshedToken.access_token,
      );

      expect(second).toHaveBeenCalledExactlyOnceWith(
        refreshedToken.access_token,
      );

      expect(third).toHaveBeenCalledExactlyOnceWith(
        refreshedToken.access_token,
      );
    });

    it('should allow another refresh after completion', () => {
      const firstToken = {
        ...refreshedToken,
        access_token: 'first-refreshed-token',
      };

      const secondToken = {
        ...refreshedToken,
        access_token: 'second-refreshed-token',
      };

      authServiceMock.refresh
        .mockReturnValueOnce(of(firstToken))
        .mockReturnValueOnce(of(secondToken));

      service.refreshAccessToken().subscribe();

      expect(store.accessToken()).toBe(
        firstToken.access_token,
      );

      service.refreshAccessToken().subscribe();

      expect(store.accessToken()).toBe(
        secondToken.access_token,
      );

      expect(authServiceMock.refresh).toHaveBeenCalledTimes(2);
    });
  });

  describe('Lifecycle coordination', () => {
    it('should reject refresh during an active authentication operation', () => {
      const operation$ = new Subject<void>();

      lifecycle.runExclusive(
        () => operation$,
      ).subscribe();

      expect(lifecycle.busy()).toBe(true);

      const error = vi.fn();

      service.refreshAccessToken().subscribe({
        error,
      });

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Authentication operation in progress'),
      );

      expect(authServiceMock.refresh).not.toHaveBeenCalled();

      operation$.complete();
    });

    it('should allow refresh during initialization', () => {
      const operation$ = new Subject<void>();

      lifecycle.runExclusive(
        () => operation$,
      ).subscribe();

      authServiceMock.refresh.mockReturnValue(
        of(refreshedToken),
      );

      const next = vi.fn();

      service.refreshAccessToken(true).subscribe({
        next,
      });

      expect(next).toHaveBeenCalledWith(
        refreshedToken.access_token,
      );

      expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);

      operation$.complete();
    });
  });

  describe('Refresh failure handling', () => {
    it('should clear the local session after refresh failure', () => {
      const failure = new Error('Refresh failed');

      authServiceMock.refresh.mockReturnValue(
        throwError(() => failure),
      );

      const error = vi.fn();

      service.refreshAccessToken().subscribe({
        error,
      });

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);

      expect(store.accessToken()).toBeNull();
      expect(store.user()).toBeNull();
      expect(store.roles()).toEqual([]);
      expect(store.status()).toBe('anonymous');
      expect(store.isAuthenticated()).toBe(false);
    });

    it('should invalidate the lifecycle after refresh failure', () => {
      const generation = lifecycle.generation();

      authServiceMock.refresh.mockReturnValue(
        throwError(() => new Error('Refresh failed')),
      );

      service.refreshAccessToken().subscribe({
        error: vi.fn(),
      });

      expect(lifecycle.generation()).toBe(generation + 1);
      expect(lifecycle.isCurrent(generation)).toBe(false);
    });

    it('should permit a subsequent refresh after failure and session restoration', () => {
      authServiceMock.refresh
        .mockReturnValueOnce(
          throwError(() => new Error('Refresh failed')),
        )
        .mockReturnValueOnce(
          of(refreshedToken),
        );

      service.refreshAccessToken().subscribe({
        error: vi.fn(),
      });

      expect(store.isAuthenticated()).toBe(false);

      store.setSession(
        'restored-access-token',
        mockUser,
        ['user'],
      );

      const next = vi.fn();

      service.refreshAccessToken().subscribe(next);

      expect(next).toHaveBeenCalledWith(
        refreshedToken.access_token,
      );

      expect(store.accessToken()).toBe(
        refreshedToken.access_token,
      );

      expect(store.isAuthenticated()).toBe(true);
      expect(authServiceMock.refresh).toHaveBeenCalledTimes(2);
    });
  });

  describe('Stale operation protection', () => {
    it('should reject a stale refresh response after session invalidation', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      const next = vi.fn();
      const error = vi.fn();

      service.refreshAccessToken().subscribe({
        next,
        error,
      });

      lifecycle.invalidate();
      store.clearSession();

      response$.next(refreshedToken);
      response$.complete();

      expect(next).not.toHaveBeenCalled();

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Stale refresh response'),
      );

      expect(store.accessToken()).toBeNull();
      expect(store.user()).toBeNull();
      expect(store.isAuthenticated()).toBe(false);
    });

    it('should not clear a newer session when an older refresh fails', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      const error = vi.fn();

      service.refreshAccessToken().subscribe({
        error,
      });

      lifecycle.invalidate();

      const newerUser: UserResponse = {
        ...mockUser,
        id: 'user-002',
        email: 'another@example.com',
      };

      store.setSession(
        'new-session-token',
        newerUser,
        ['admin'],
      );

      const currentGeneration = lifecycle.generation();
      const failure = new Error('Old refresh failed');

      response$.error(failure);

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);

      expect(store.accessToken()).toBe('new-session-token');
      expect(store.user()).toEqual(newerUser);
      expect(store.roles()).toEqual(['admin']);
      expect(store.isAuthenticated()).toBe(true);

      expect(lifecycle.generation()).toBe(currentGeneration);
    });

    it('should reject a stale operation before sending the refresh request', () => {
      const lock$ = new Subject<void>();

      authTabMock.runExclusive.mockImplementationOnce(
        <T>(operation: () => Observable<T>): Observable<T> =>
          lock$.pipe(
            switchMap(() => defer(operation)),
          ),
      );

      authServiceMock.refresh.mockReturnValue(
        of(refreshedToken),
      );

      const error = vi.fn();

      service.refreshAccessToken().subscribe({
        error,
      });

      lifecycle.invalidate();
      store.clearSession();

      lock$.next();
      lock$.complete();

      expect(authServiceMock.refresh).not.toHaveBeenCalled();

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Stale refresh operation'),
      );
    });
  });

  describe('Browser session validation', () => {
    it('should reject refresh when the browser session has changed', () => {
      const failure = new Error(
        'Session changed in another browser tab',
      );

      authTabMock.assertCurrentSession.mockImplementationOnce(
        () => {
          lifecycle.invalidate();
          store.clearSession();

          throw failure;
        },
      );

      const error = vi.fn();

      service.refreshAccessToken().subscribe({
        error,
      });

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);

      expect(authServiceMock.refresh).not.toHaveBeenCalled();
      expect(authTabMock.runExclusive).not.toHaveBeenCalled();

      expect(store.isAuthenticated()).toBe(false);
      expect(store.accessToken()).toBeNull();
    });

    it('should revalidate the browser session before storing a refreshed token', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      const next = vi.fn();
      const error = vi.fn();

      service.refreshAccessToken().subscribe({
        next,
        error,
      });

      const failure = new Error(
        'Session changed in another browser tab',
      );

      authTabMock.assertCurrentSession.mockImplementationOnce(
        () => {
          lifecycle.invalidate();
          store.clearSession();

          throw failure;
        },
      );

      response$.next(refreshedToken);
      response$.complete();

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledExactlyOnceWith(failure);

      expect(store.accessToken()).toBeNull();
      expect(store.isAuthenticated()).toBe(false);
    });
  });

  describe('Subscriber cancellation', () => {
    it('should continue an active refresh after the original subscriber unsubscribes', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      const first = vi.fn();
      const second = vi.fn();

      const subscription = service
        .refreshAccessToken()
        .subscribe(first);

      subscription.unsubscribe();

      expect(response$.observed).toBe(true);

      service.refreshAccessToken().subscribe(second);

      expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);

      response$.next(refreshedToken);
      response$.complete();

      expect(first).not.toHaveBeenCalled();

      expect(second).toHaveBeenCalledExactlyOnceWith(
        refreshedToken.access_token,
      );

      expect(store.accessToken()).toBe(
        refreshedToken.access_token,
      );
    });
  });

  describe('Waiting for refresh', () => {
    it('should return immediately when no refresh is pending', () => {
      const next = vi.fn();
      const complete = vi.fn();

      service.waitForRefresh().subscribe({
        next,
        complete,
      });

      expect(next).toHaveBeenCalledExactlyOnceWith(undefined);
      expect(complete).toHaveBeenCalledTimes(1);

      expect(authServiceMock.refresh).not.toHaveBeenCalled();
    });

    it('should wait until an active refresh emits its result', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      service.refreshAccessToken().subscribe();

      const next = vi.fn();
      const complete = vi.fn();

      service.waitForRefresh().subscribe({
        next,
        complete,
      });

      expect(next).not.toHaveBeenCalled();
      expect(complete).not.toHaveBeenCalled();

      response$.next(refreshedToken);
      response$.complete();

      expect(next).toHaveBeenCalledExactlyOnceWith(undefined);
      expect(complete).toHaveBeenCalledTimes(1);

      expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);
    });

    it('should complete safely when an active refresh fails', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      service.refreshAccessToken().subscribe({
        error: vi.fn(),
      });

      const next = vi.fn();
      const error = vi.fn();
      const complete = vi.fn();

      service.waitForRefresh().subscribe({
        next,
        error,
        complete,
      });

      response$.error(
        new Error('Refresh failed'),
      );

      expect(next).toHaveBeenCalledExactlyOnceWith(undefined);
      expect(error).not.toHaveBeenCalled();
      expect(complete).toHaveBeenCalledTimes(1);

      expect(store.isAuthenticated()).toBe(false);
    });
  });

  describe('Shared refresh failures', () => {
    it('should propagate the same failure to all waiting refresh subscribers', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.refresh.mockReturnValue(response$);

      const firstError = vi.fn();
      const secondError = vi.fn();

      service.refreshAccessToken().subscribe({
        error: firstError,
      });

      service.refreshAccessToken().subscribe({
        error: secondError,
      });

      const generation = lifecycle.generation();
      const failure = new Error('Refresh request failed');

      response$.error(failure);

      expect(firstError).toHaveBeenCalledExactlyOnceWith(failure);
      expect(secondError).toHaveBeenCalledExactlyOnceWith(failure);

      expect(authServiceMock.refresh).toHaveBeenCalledTimes(1);

      expect(lifecycle.generation()).toBe(generation + 1);
      expect(store.isAuthenticated()).toBe(false);
    });
  });
});

