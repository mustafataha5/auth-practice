
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import {
  Observable,
  Subject,
  switchMap,
  defer,
  of,
  throwError,
} from 'rxjs';

import { AuthFacade } from './auth.facade';

import { AuthService } from '../services/auth.service';
import { AuthLifecycleService } from '../services/auth-lifecycle.service';
import { TokenRefreshService } from '../services/token-refresh';
import { AuthTabService } from '../services/auth-tab';

import { AuthStore } from '../stores/auth.store';

import {
  LoginRequest,
  TokenResponse,
  LogoutResponse,
  UserRegister,
} from '../models/auth.model';

import {
  UserResponse,
  UserRolesResponse,
} from '../models/user.model';

const credentials: LoginRequest = {
  email: 'user@example.com',
  password: 'TestPassword123!',
};

const mockUser: UserResponse = {
  id: 'user-001',
  email: 'user@example.com',
  is_active: true,
  created_at: '2026-12-10T00:00:00Z',
};

const mockRoles: UserRolesResponse = {
  user_id: mockUser.id,
  roles: ['USER'],
};

const mockToken: TokenResponse = {
  access_token: 'test-access-token',
  token_type: 'bearer',
  expires_in: 900,
};

describe('AuthFacade', () => {
  let facade: AuthFacade;
  let store: AuthStore;
  let lifecycle: AuthLifecycleService;

  const authServiceMock = {
    register: vi.fn<
      (data: UserRegister) => Observable<{ message: string }>
    >(),

    login: vi.fn<
      (data: LoginRequest) => Observable<TokenResponse>
    >(),

    logout: vi.fn<
      () => Observable<LogoutResponse>
    >(),

    me: vi.fn<
      () => Observable<UserResponse>
    >(),

    getRoles: vi.fn<
      () => Observable<UserRolesResponse>
    >(),
  };

  const tokenRefreshMock = {
    refreshAccessToken: vi.fn<
      (duringInitialization?: boolean) => Observable<string>
    >(),

    waitForRefresh: vi.fn<
      () => Observable<void>
    >(),
  };

  const pending = signal<string | null>(null);
  const authTabMock = {
    assertCurrentSession: vi.fn(),

    get pendingLogout() { return pending(); },
    publishSessionChange: vi.fn((loggingOut = false) => {
      pending.set(loggingOut ? 'logout:test' : null);
    }),

    runExclusive: vi.fn(
      <T>(operation: () => Observable<T>): Observable<T> =>
        defer(operation),
    ),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    pending.set(null);

    authServiceMock.register.mockReturnValue(
      of({ message: 'Registration request received' }),
    );

    authServiceMock.login.mockReturnValue(
      of(mockToken),
    );

    authServiceMock.logout.mockReturnValue(
      of({ message: 'Logged out' }),
    );

    authServiceMock.me.mockReturnValue(
      of(mockUser),
    );

    authServiceMock.getRoles.mockReturnValue(
      of(mockRoles),
    );

    tokenRefreshMock.refreshAccessToken.mockReturnValue(
      of(mockToken.access_token),
    );

    tokenRefreshMock.waitForRefresh.mockReturnValue(
      of(undefined),
    );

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
          provide: TokenRefreshService,
          useValue: tokenRefreshMock,
        },
        {
          provide: AuthTabService,
          useValue: authTabMock,
        },
      ],
    });

    facade = TestBed.inject(AuthFacade);
    store = TestBed.inject(AuthStore);
    lifecycle = TestBed.inject(AuthLifecycleService);
  });

  function establishSession(
    roles: string[] = ['user'],
  ): void {
    store.setSession(
      'existing-access-token',
      mockUser,
      roles,
    );
  }

  function expectAnonymousSession(): void {
    expect(store.accessToken()).toBeNull();
    expect(facade.user()).toBeNull();
    expect(facade.roles()).toEqual([]);
    expect(facade.status()).toBe('anonymous');
    expect(facade.isAuthenticated()).toBe(false);
    expect(facade.isAdmin()).toBe(false);
  }

  describe('Initial state and selectors', () => {
    it('should be created', () => {
      expect(facade).toBeTruthy();
    });

    it('should expose the initial authentication state', () => {
      expect(facade.user()).toBeNull();
      expect(facade.roles()).toEqual([]);
      expect(facade.status()).toBe('initializing');
      expect(facade.isInitialized()).toBe(false);
      expect(facade.isAuthenticated()).toBe(false);
      expect(facade.isLoading()).toBe(true);
      expect(facade.isAdmin()).toBe(false);
      expect(facade.isBusy()).toBe(false);
    });

    it('should expose authenticated user and administrator state', () => {
      establishSession(['ADMIN', 'USER']);

      expect(facade.user()).toEqual(mockUser);
      expect(facade.roles()).toEqual(['admin', 'user']);
      expect(facade.status()).toBe('authenticated');
      expect(facade.isAuthenticated()).toBe(true);
      expect(facade.isAdmin()).toBe(true);
      expect(facade.hasRole('admin')).toBe(true);
      expect(facade.hasRole('user')).toBe(true);
    });

    it('should reject role checks for anonymous users', () => {
      store.clearSession();

      expect(facade.hasRole('admin')).toBe(false);
      expect(facade.hasRole('user')).toBe(false);
    });
  });

  describe('Registration', () => {
    it('should delegate registration without authenticating the user', () => {
      const next = vi.fn();

      facade.register(credentials).subscribe(next);

      expect(
        authServiceMock.register,
      ).toHaveBeenCalledExactlyOnceWith(credentials);

      expect(next).toHaveBeenCalledExactlyOnceWith({ message: 'Registration request received' });
      expect(facade.isAuthenticated()).toBe(false);
      expect(authTabMock.publishSessionChange).not.toHaveBeenCalled();
    });

    it('should propagate registration failures', () => {
      const failure = new Error('Registration failed');

      authServiceMock.register.mockReturnValue(
        throwError(() => failure),
      );

      const error = vi.fn();

      facade.register(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);
      expect(facade.isAuthenticated()).toBe(false);
    });
  });

  describe('Session initialization', () => {
    it('should restore an authenticated session at startup', () => {
      const next = vi.fn();

      facade.initialize().subscribe(next);

      expect(
        tokenRefreshMock.refreshAccessToken,
      ).toHaveBeenCalledExactlyOnceWith(true);

      expect(authServiceMock.me).toHaveBeenCalledTimes(1);
      expect(authServiceMock.getRoles).toHaveBeenCalledTimes(1);

      expect(store.accessToken()).toBe(mockToken.access_token);
      expect(facade.user()).toEqual(mockUser);
      expect(facade.roles()).toEqual(['user']);
      expect(facade.isAuthenticated()).toBe(true);
      expect(facade.isInitialized()).toBe(true);
      expect(facade.isLoading()).toBe(false);
      expect(facade.isBusy()).toBe(false);

      expect(next).toHaveBeenCalledExactlyOnceWith(undefined);

      expect(authTabMock.publishSessionChange).not.toHaveBeenCalled();
    });

    it('should skip initialization when a session is already initialized', () => {
      establishSession();

      facade.initialize().subscribe();

      expect(
        tokenRefreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expect(facade.isAuthenticated()).toBe(true);
    });

    it('should skip repeated initialization for an anonymous session', () => {
      store.clearSession();

      facade.initialize().subscribe();

      expect(
        tokenRefreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expectAnonymousSession();
    });

    it('should become anonymous when startup refresh fails', () => {
      tokenRefreshMock.refreshAccessToken.mockReturnValue(
        throwError(() => new Error('No valid refresh session')),
      );

      const next = vi.fn();
      const error = vi.fn();

      facade.initialize().subscribe({ next, error });

      expectAnonymousSession();

      expect(facade.isInitialized()).toBe(true);
      expect(facade.isBusy()).toBe(false);
      expect(error).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledExactlyOnceWith(undefined);

      expect(authServiceMock.me).not.toHaveBeenCalled();
      expect(authServiceMock.getRoles).not.toHaveBeenCalled();
    });

    it('should clear the session if startup profile loading fails', () => {
      authServiceMock.me.mockReturnValue(
        throwError(() => new Error('Profile loading failed')),
      );

      const error = vi.fn();

      facade.initialize().subscribe({ error });

      expectAnonymousSession();
      expect(error).not.toHaveBeenCalled();
      expect(facade.isBusy()).toBe(false);
    });

    it('should clear the session if startup role loading fails', () => {
      authServiceMock.getRoles.mockReturnValue(
        throwError(() => new Error('Role loading failed')),
      );

      facade.initialize().subscribe();

      expectAnonymousSession();
      expect(facade.isBusy()).toBe(false);
    });
  });

  describe('Login', () => {
    it('should defer login until subscription', () => {
      const login$ = facade.login(credentials);

      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(facade.isBusy()).toBe(false);

      login$.subscribe();

      expect(authServiceMock.login).toHaveBeenCalledTimes(1);
    });

    it('should establish a complete authenticated session', () => {
      const next = vi.fn();

      facade.login(credentials).subscribe(next);

      expect(
        authServiceMock.login,
      ).toHaveBeenCalledExactlyOnceWith(credentials);

      expect(authServiceMock.me).toHaveBeenCalledTimes(1);
      expect(authServiceMock.getRoles).toHaveBeenCalledTimes(1);

      expect(store.accessToken()).toBe(mockToken.access_token);
      expect(facade.user()).toEqual(mockUser);
      expect(facade.roles()).toEqual(['user']);
      expect(facade.isAuthenticated()).toBe(true);
      expect(facade.isBusy()).toBe(false);

      expect(next).toHaveBeenCalledExactlyOnceWith(undefined);
    });

    it('should normalize administrator roles returned by the API', () => {
      authServiceMock.getRoles.mockReturnValue(
        of({
          user_id: mockUser.id,
          roles: ['ADMIN', 'USER'],
        }),
      );

      facade.login(credentials).subscribe();

      expect(facade.isAdmin()).toBe(true);
      expect(facade.hasRole('admin')).toBe(true);
      expect(facade.roles()).toEqual(['admin', 'user']);
    });

    it('should invalidate the previous local generation before login', () => {
      establishSession(['admin']);

      const generation = lifecycle.generation();

      facade.login(credentials).subscribe();

      expect(lifecycle.generation()).toBe(generation + 1);
      expect(lifecycle.isCurrent(generation)).toBe(false);
    });

    it('should clear the old session while login is pending', () => {
      establishSession(['admin']);

      const loginResponse$ = new Subject<TokenResponse>();

      authServiceMock.login.mockReturnValue(loginResponse$);

      facade.login(credentials).subscribe();

      expect(facade.status()).toBe('loading');
      expect(facade.isLoading()).toBe(true);
      expect(facade.isBusy()).toBe(true);

      expect(store.accessToken()).toBeNull();
      expect(facade.user()).toBeNull();
      expect(facade.roles()).toEqual([]);
      expect(facade.isAuthenticated()).toBe(false);
      expect(facade.isAdmin()).toBe(false);

      loginResponse$.next(mockToken);
      loginResponse$.complete();

      expect(facade.isAuthenticated()).toBe(true);
      expect(facade.isBusy()).toBe(false);
    });

    it('should send the access token to the store before loading profile and roles', () => {
      authServiceMock.me.mockImplementation(() => {
        expect(store.accessToken()).toBe(mockToken.access_token);

        return of(mockUser);
      });

      authServiceMock.getRoles.mockImplementation(() => {
        expect(store.accessToken()).toBe(mockToken.access_token);

        return of(mockRoles);
      });

      facade.login(credentials).subscribe();

      expect(facade.isAuthenticated()).toBe(true);
    });

    it('should wait for both profile and roles before authenticating', () => {
      const profile$ = new Subject<UserResponse>();
      const roles$ = new Subject<UserRolesResponse>();

      authServiceMock.me.mockReturnValue(profile$);
      authServiceMock.getRoles.mockReturnValue(roles$);

      facade.login(credentials).subscribe();

      profile$.next(mockUser);
      profile$.complete();

      expect(facade.isAuthenticated()).toBe(false);

      roles$.next(mockRoles);
      roles$.complete();

      expect(facade.isAuthenticated()).toBe(true);
      expect(facade.isBusy()).toBe(false);
    });

    it('should clear local authentication state after login failure', () => {
      establishSession(['admin']);

      const failure = new Error('Invalid credentials');

      authServiceMock.login.mockReturnValue(
        throwError(() => failure),
      );

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);
      expectAnonymousSession();
      expect(facade.isBusy()).toBe(false);
    });

    it('should clear a partially loaded session after profile failure', () => {
      const failure = new Error('Profile loading failed');

      authServiceMock.me.mockReturnValue(
        throwError(() => failure),
      );

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);
      expectAnonymousSession();
    });

    it('should clear a partially loaded session after role failure', () => {
      const failure = new Error('Roles loading failed');

      authServiceMock.getRoles.mockReturnValue(
        throwError(() => failure),
      );

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);
      expectAnonymousSession();
    });

    it('should allow login recovery after a failed attempt', () => {
      authServiceMock.login.mockReturnValueOnce(
        throwError(() => new Error('Invalid credentials')),
      );

      facade.login(credentials).subscribe({
        error: vi.fn(),
      });

      expectAnonymousSession();

      facade.login(credentials).subscribe();

      expect(facade.isAuthenticated()).toBe(true);
      expect(authServiceMock.login).toHaveBeenCalledTimes(2);
    });
  });

  describe('Session integrity validation', () => {
    it('should reject inactive user accounts', () => {
      authServiceMock.me.mockReturnValue(
        of({
          ...mockUser,
          is_active: false,
        }),
      );

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Invalid authentication session'),
      );

      expectAnonymousSession();
    });

    it('should reject roles associated with a different user', () => {
      authServiceMock.getRoles.mockReturnValue(
        of({
          user_id: 'different-user',
          roles: ['admin'],
        }),
      );

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Invalid authentication session'),
      );

      expectAnonymousSession();
      expect(facade.hasRole('admin')).toBe(false);
    });

    it('should reject an empty access token', () => {
      authServiceMock.login.mockReturnValue(
        of({
          ...mockToken,
          access_token: '',
        }),
      );

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Invalid authentication session'),
      );

      expectAnonymousSession();
    });

    it('should preserve an access token updated during session loading', () => {
      const profile$ = new Subject<UserResponse>();

      authServiceMock.me.mockReturnValue(profile$);

      facade.login(credentials).subscribe();

      store.setAccessToken('newer-access-token');

      profile$.next(mockUser);
      profile$.complete();

      expect(store.accessToken()).toBe('newer-access-token');
      expect(facade.isAuthenticated()).toBe(true);
    });
  });

  describe('Pending logout', () => {
    it('still requests server logout when the storage write fails', () => {
      establishSession();
      authTabMock.publishSessionChange.mockImplementationOnce(() => {
        throw new DOMException('Storage full', 'QuotaExceededError');
      });
      facade.logout().subscribe();
      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
      expectAnonymousSession();
    });

    it('retains the intent after a failed logout', () => {
      establishSession();
      authServiceMock.logout.mockReturnValue(throwError(() => new Error('offline')));
      facade.logout().subscribe({ error: vi.fn() });
      expectAnonymousSession();
      expect(pending()).toBe('logout:test');
    });

    it('retries logout instead of restoring the session at startup', () => {
      pending.set('logout:old');
      facade.initialize().subscribe();
      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
      expect(tokenRefreshMock.refreshAccessToken).not.toHaveBeenCalled();
      expect(pending()).toBeNull();
      expectAnonymousSession();
    });

    it('stays anonymous if the API is still unavailable on reload', () => {
      pending.set('logout:old');
      authServiceMock.logout.mockReturnValue(throwError(() => new Error('offline')));
      facade.initialize().subscribe();
      expect(tokenRefreshMock.refreshAccessToken).not.toHaveBeenCalled();
      expect(pending()).toBe('logout:old');
      expectAnonymousSession();
    });

    it('does not replace an unconfirmed cookie with a login', () => {
      pending.set('logout:old');
      authServiceMock.logout.mockReturnValue(throwError(() => new Error('offline')));
      facade.login(credentials).subscribe({ error: vi.fn() });
      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(pending()).toBe('logout:old');
    });

    it('waits for confirmation before sending credentials', () => {
      pending.set('logout:old');
      const confirmation = new Subject<LogoutResponse>();
      authServiceMock.logout.mockReturnValue(confirmation);
      facade.login(credentials).subscribe();
      expect(authServiceMock.login).not.toHaveBeenCalled();
      confirmation.next({});
      confirmation.complete();
      expect(pending()).toBeNull();
      expect(facade.isAuthenticated()).toBe(true);
    });

    it('does not log out a new session when a queued retry gets the lock', () => {
      pending.set('logout:old');
      const gate = new Subject<void>();
      authTabMock.runExclusive.mockImplementationOnce(
        operation => gate.pipe(switchMap(() => operation())),
      );
      facade.initialize().subscribe();
      pending.set(null);
      lifecycle.invalidate();
      store.setSession('new', mockUser, ['user']);
      gate.next();
      gate.complete();
      expect(authServiceMock.logout).not.toHaveBeenCalled();
      expect(store.accessToken()).toBe('new');
    });
  });

  describe('Logout', () => {
    it('should clear all local credentials and roles', () => {
      establishSession(['admin']);

      const next = vi.fn();

      facade.logout().subscribe(next);

      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
      expectAnonymousSession();
      expect(facade.isBusy()).toBe(false);

      expect(next).toHaveBeenCalledExactlyOnceWith(undefined);
    });

    it('should invalidate the current generation before logout', () => {
      establishSession();

      const generation = lifecycle.generation();

      facade.logout().subscribe();

      expect(lifecycle.generation()).toBe(generation + 1);
      expect(lifecycle.isCurrent(generation)).toBe(false);
    });

    it('should clear credentials immediately while logout is pending', () => {
      establishSession(['admin']);

      const response$ = new Subject<LogoutResponse>();

      authServiceMock.logout.mockReturnValue(response$);

      facade.logout().subscribe();

      expect(store.accessToken()).toBeNull();
      expect(facade.user()).toBeNull();
      expect(facade.roles()).toEqual([]);
      expect(facade.isAuthenticated()).toBe(false);
      expect(facade.isBusy()).toBe(true);
      expect(facade.status()).toBe('loading');

      response$.next({ message: 'Logged out' });
      response$.complete();

      expectAnonymousSession();
      expect(facade.isBusy()).toBe(false);
    });

    it('should remain locally anonymous when backend logout fails', () => {
      establishSession(['admin']);

      const failure = new Error('Logout request failed');

      authServiceMock.logout.mockReturnValue(
        throwError(() => failure),
      );

      const error = vi.fn();

      facade.logout().subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);

      expectAnonymousSession();
      expect(facade.isBusy()).toBe(false);
    });

    it('should allow logout even when the local session is anonymous', () => {
      store.clearSession();

      facade.logout().subscribe();

      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
      expectAnonymousSession();
    });
  });

  describe('Concurrency and refresh coordination', () => {
    it('should wait for an active refresh before sending login', () => {
      const waiting$ = new Subject<void>();

      tokenRefreshMock.waitForRefresh.mockReturnValue(waiting$);

      facade.login(credentials).subscribe();

      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(facade.isBusy()).toBe(true);

      waiting$.next();
      waiting$.complete();

      expect(authServiceMock.login).toHaveBeenCalledTimes(1);
      expect(facade.isAuthenticated()).toBe(true);
    });

    it('should wait for an active refresh before sending logout', () => {
      establishSession();

      const waiting$ = new Subject<void>();

      tokenRefreshMock.waitForRefresh.mockReturnValue(waiting$);

      facade.logout().subscribe();

      expect(authServiceMock.logout).not.toHaveBeenCalled();
      expect(facade.isAuthenticated()).toBe(false);

      waiting$.next();
      waiting$.complete();

      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
      expectAnonymousSession();
    });

    it('should reject competing login operations', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.login.mockReturnValue(response$);

      facade.login(credentials).subscribe();

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Authentication operation already in progress'),
      );

      expect(authServiceMock.login).toHaveBeenCalledTimes(1);

      response$.next(mockToken);
      response$.complete();

      expect(facade.isAuthenticated()).toBe(true);
    });

    it('should reject logout while login is pending', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.login.mockReturnValue(response$);

      facade.login(credentials).subscribe();

      const error = vi.fn();

      facade.logout().subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Authentication operation already in progress'),
      );

      expect(authServiceMock.logout).not.toHaveBeenCalled();

      response$.next(mockToken);
      response$.complete();

      expect(facade.isAuthenticated()).toBe(true);
    });

    it('should reject login while logout is pending', () => {
      establishSession();

      const response$ = new Subject<LogoutResponse>();

      authServiceMock.logout.mockReturnValue(response$);

      facade.logout().subscribe();

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Authentication operation already in progress'),
      );

      expect(authServiceMock.login).not.toHaveBeenCalled();

      response$.next({});
      response$.complete();

      expectAnonymousSession();
    });
  });

  describe('Stale authentication operation protection', () => {
    it('should reject a login response from an invalidated generation', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.login.mockReturnValue(response$);

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      lifecycle.invalidate();
      store.clearSession();

      response$.next(mockToken);
      response$.complete();

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Authentication session changed'),
      );

      expect(authServiceMock.me).not.toHaveBeenCalled();

      expectAnonymousSession();
    });

    it('should reject stale profile and role responses', () => {
      const profile$ = new Subject<UserResponse>();

      authServiceMock.me.mockReturnValue(profile$);

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      lifecycle.invalidate();
      store.clearSession();

      profile$.next(mockUser);
      profile$.complete();

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Authentication session changed'),
      );

      expectAnonymousSession();
    });

    it('should preserve a newer session when an old login fails', () => {
      const response$ = new Subject<TokenResponse>();

      authServiceMock.login.mockReturnValue(response$);

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      lifecycle.invalidate();

      store.setSession(
        'new-session-token',
        mockUser,
        ['admin'],
      );

      const failure = new Error('Old login failed');

      response$.error(failure);

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);

      expect(store.accessToken()).toBe('new-session-token');
      expect(facade.isAuthenticated()).toBe(true);
      expect(facade.isAdmin()).toBe(true);
    });

    it('should preserve a newer session when an old logout completes', () => {
      establishSession();

      const response$ = new Subject<LogoutResponse>();

      authServiceMock.logout.mockReturnValue(response$);

      const error = vi.fn();

      facade.logout().subscribe({ error });

      lifecycle.invalidate();

      store.setSession(
        'new-session-token',
        mockUser,
        ['admin'],
      );

      response$.next({});
      response$.complete();

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error('Authentication session changed'),
      );

      expect(store.accessToken()).toBe('new-session-token');
      expect(facade.isAuthenticated()).toBe(true);
    });

    it('should preserve a newer session when an old logout fails', () => {
      establishSession();

      const response$ = new Subject<LogoutResponse>();

      authServiceMock.logout.mockReturnValue(response$);

      const error = vi.fn();

      facade.logout().subscribe({ error });

      lifecycle.invalidate();

      store.setSession(
        'new-session-token',
        mockUser,
        ['admin'],
      );

      const failure = new Error('Old logout failed');

      response$.error(failure);

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);
      expect(store.accessToken()).toBe('new-session-token');
      expect(facade.isAuthenticated()).toBe(true);
    });
  });

  describe('Cross-tab coordination', () => {
    it('should publish a session change before the login request', () => {
      authServiceMock.login.mockImplementation(() => {
        expect(
          authTabMock.publishSessionChange,
        ).toHaveBeenCalledTimes(1);

        return of(mockToken);
      });

      facade.login(credentials).subscribe();

      expect(authTabMock.runExclusive).toHaveBeenCalledTimes(1);
      expect(facade.isAuthenticated()).toBe(true);
    });

    it('should publish a session change before the logout request', () => {
      establishSession();

      authServiceMock.logout.mockImplementation(() => {
        expect(
          authTabMock.publishSessionChange,
        ).toHaveBeenCalledTimes(1);

        return of({});
      });

      facade.logout().subscribe();

      expect(authTabMock.runExclusive).toHaveBeenCalledTimes(1);
      expectAnonymousSession();
    });

    it('should prevent login if the browser session becomes invalid', () => {
      const failure = new Error(
        'Session changed in another browser tab',
      );

      authTabMock.assertCurrentSession.mockImplementationOnce(
        () => {
          throw failure;
        },
      );

      const error = vi.fn();

      facade.login(credentials).subscribe({ error });

      expect(error).toHaveBeenCalledExactlyOnceWith(failure);
      expect(authServiceMock.login).not.toHaveBeenCalled();
      expect(authTabMock.publishSessionChange).not.toHaveBeenCalled();
      expect(facade.isBusy()).toBe(false);
    });
  });

  describe('Initialization security regressions', () => {
    it('should not clear the store during concurrent startup initialization', () => {
      const refresh$ = new Subject<string>();

      tokenRefreshMock.refreshAccessToken.mockReturnValue(
        refresh$,
      );

      facade.initialize().subscribe();

      expect(facade.status()).toBe('initializing');
      expect(facade.isBusy()).toBe(true);

      facade.initialize().subscribe();

      // Capture the state before the original refresh completes.
      const statusDuringRefresh = facade.status();

      refresh$.next(mockToken.access_token);
      refresh$.complete();

      expect(statusDuringRefresh).toBe('initializing');

      expect(
        tokenRefreshMock.refreshAccessToken,
      ).toHaveBeenCalledTimes(1);

      expect(facade.isAuthenticated()).toBe(true);
    });

    it('should preserve a newer session when outdated initialization fails', () => {
      const refresh$ = new Subject<string>();

      tokenRefreshMock.refreshAccessToken.mockReturnValue(
        refresh$,
      );

      facade.initialize().subscribe();

      lifecycle.invalidate();

      store.setSession(
        'new-session-token',
        mockUser,
        ['admin'],
      );

      refresh$.error(
        new Error('Outdated initialization failed'),
      );

      expect(store.accessToken()).toBe('new-session-token');
      expect(facade.isAuthenticated()).toBe(true);
      expect(facade.isAdmin()).toBe(true);
    });
  });
});
