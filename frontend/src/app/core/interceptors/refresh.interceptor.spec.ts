import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { TestBed } from '@angular/core/testing';

import {
  of,
  Subject,
  throwError,
} from 'rxjs';

import { vi } from 'vitest';

import { refreshInterceptor } from './refresh.interceptor';
import { authInterceptor } from './auth.interceptor';

import { AuthStore } from '../stores/auth.store';
import { AuthLifecycleService } from '../services/auth-lifecycle.service';
import { TokenRefreshService } from '../services/token-refresh';
import { AuthTabService } from '../services/auth-tab';

import { environment } from '../../../environments/environment';

describe('refreshInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authStore: AuthStore;
  let lifecycle: AuthLifecycleService;

  const apiUrl = environment.apiUrl.replace(/\/+$/, '');

  const originalToken = 'original-access-token';
  const refreshedToken = 'refreshed-access-token';

  const protectedUrl = `${apiUrl}/auth/me`;

  const user = {
    id: 'user-1',
    email: 'user@example.com',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  };

  const refreshMock = {
    refreshAccessToken: vi.fn(),
  };

  const tabMock = {
    assertCurrentSession: vi.fn(),
  };

  const unauthorized = {
    status: 401,
    statusText: 'Unauthorized',
  };

  function establishSession(): void {
    authStore.setSession(
      originalToken,
      user,
      ['user'],
    );
  }

  function mockSuccessfulRefresh(): void {
    refreshMock.refreshAccessToken.mockImplementation(
      () => {
        authStore.setAccessToken(refreshedToken);
        return of(refreshedToken);
      },
    );
  }

  beforeEach(() => {
    vi.resetAllMocks();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([
            authInterceptor,
            refreshInterceptor,
          ]),
        ),

        provideHttpClientTesting(),

        {
          provide: TokenRefreshService,
          useValue: refreshMock,
        },

        {
          provide: AuthTabService,
          useValue: tabMock,
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);

    authStore = TestBed.inject(AuthStore);
    lifecycle = TestBed.inject(AuthLifecycleService);

    establishSession();
    mockSuccessfulRefresh();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  // --------------------------------------------------
  // Request eligibility
  // --------------------------------------------------

  describe('request eligibility', () => {
    const protectedPaths = [
      '/auth/me',
      '/users/me/roles',
      '/admin/users',
      '/admin/stats',
    ];

    it.each(protectedPaths)(
      'should refresh protected GET requests: %s',
      path => {
        const url = `${apiUrl}${path}`;
        const next = vi.fn();

        http.get(url).subscribe(next);

        const initial = httpTesting.expectOne(url);

        expect(
          initial.request.headers.get('Authorization'),
        ).toBe(`Bearer ${originalToken}`);

        initial.flush({}, unauthorized);

        expect(
          refreshMock.refreshAccessToken,
        ).toHaveBeenCalledTimes(1);

        const retry = httpTesting.expectOne(url);

        expect(
          retry.request.headers.get('Authorization'),
        ).toBe(`Bearer ${refreshedToken}`);

        retry.flush({ success: true });

        expect(next).toHaveBeenCalledWith({
          success: true,
        });
      },
    );

    const excludedPaths = [
      '/auth/login',
      '/auth/register',
      '/auth/refresh',
      '/auth/logout',
      '/unknown',
    ];

    it.each(excludedPaths)(
      'should not refresh excluded endpoints: %s',
      path => {
        const url = `${apiUrl}${path}`;
        const error = vi.fn();

        http.get(url).subscribe({ error });

        httpTesting
          .expectOne(url)
          .flush({}, unauthorized);

        expect(
          refreshMock.refreshAccessToken,
        ).not.toHaveBeenCalled();

        expect(error).toHaveBeenCalledTimes(1);
        expect(error.mock.calls[0][0].status).toBe(401);

        httpTesting.expectNone(url);
      },
    );

    it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
      'should not refresh %s requests',
      method => {
        const error = vi.fn();

        http.request(method, protectedUrl).subscribe({
          error,
        });

        const request = httpTesting.expectOne({
          method,
          url: protectedUrl,
        });

        request.flush({}, unauthorized);

        expect(
          refreshMock.refreshAccessToken,
        ).not.toHaveBeenCalled();

        expect(error).toHaveBeenCalledTimes(1);

        httpTesting.expectNone(protectedUrl);
      },
    );

    it('should not refresh external requests', () => {
      const url = 'https://external.invalid/api/v1/auth/me';
      const error = vi.fn();

      http.get(url).subscribe({ error });

      const request = httpTesting.expectOne(url);

      expect(
        request.request.headers.has('Authorization'),
      ).toBe(false);

      request.flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expect(
        tabMock.assertCurrentSession,
      ).not.toHaveBeenCalled();

      expect(error).toHaveBeenCalledTimes(1);
    });

    it('should support protected URLs with query parameters', () => {
      const url = `${apiUrl}/admin/users?offset=0&limit=10`;

      http.get(url).subscribe();

      httpTesting
        .expectOne(url)
        .flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).toHaveBeenCalledTimes(1);

      const retry = httpTesting.expectOne(url);

      expect(
        retry.request.headers.get('Authorization'),
      ).toBe(`Bearer ${refreshedToken}`);

      retry.flush([]);
    });

    it('should support normalized trailing slashes', () => {
      const url = `${protectedUrl}/`;

      http.get(url).subscribe();

      httpTesting
        .expectOne(url)
        .flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).toHaveBeenCalledTimes(1);

      httpTesting.expectOne(url).flush(user);
    });

    it('should not refresh URLs escaping the API prefix', () => {
      const url = `${apiUrl}/../auth/me`;
      const error = vi.fn();

      http.get(url).subscribe({ error });

      const request = httpTesting.expectOne(url);

      expect(
        request.request.headers.has('Authorization'),
      ).toBe(false);

      request.flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expect(error).toHaveBeenCalledTimes(1);
    });
  });

  // --------------------------------------------------
  // Normal requests
  // --------------------------------------------------

  describe('successful requests', () => {
    it('should not refresh a successful request', () => {
      const next = vi.fn();

      http.get(protectedUrl).subscribe(next);

      httpTesting.expectOne(protectedUrl).flush(user);

      expect(next).toHaveBeenCalledWith(user);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();
    });

    it('should preserve the response body', () => {
      const response = {
        id: 'user-1',
        email: 'user@example.com',
      };

      const next = vi.fn();

      http.get(protectedUrl).subscribe(next);

      httpTesting
        .expectOne(protectedUrl)
        .flush(response);

      expect(next).toHaveBeenCalledWith(response);
    });
  });

  // --------------------------------------------------
  // HTTP errors
  // --------------------------------------------------

  describe('HTTP error handling', () => {
    it.each([400, 403, 404, 409, 422, 429, 500, 503])(
      'should not refresh HTTP %i errors',
      status => {
        const error = vi.fn();

        http.get(protectedUrl).subscribe({ error });

        httpTesting.expectOne(protectedUrl).flush(
          {},
          {
            status,
            statusText: 'Request failed',
          },
        );

        expect(
          refreshMock.refreshAccessToken,
        ).not.toHaveBeenCalled();

        expect(error).toHaveBeenCalledTimes(1);
        expect(error.mock.calls[0][0].status).toBe(status);

        httpTesting.expectNone(protectedUrl);
      },
    );

    it('should not refresh network errors', () => {
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .error(new ProgressEvent('error'));

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expect(error.mock.calls[0][0].status).toBe(0);
    });

    it('should propagate a refresh failure', () => {
      const failure = new HttpErrorResponse({
        status: 401,
        statusText: 'Refresh rejected',
      });

      refreshMock.refreshAccessToken.mockReturnValue(
        throwError(() => failure),
      );

      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).toHaveBeenCalledTimes(1);

      expect(error).toHaveBeenCalledWith(failure);

      httpTesting.expectNone(protectedUrl);
    });

    it('should not retry indefinitely after another 401', () => {
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).toHaveBeenCalledTimes(1);

      expect(error).toHaveBeenCalledTimes(1);
      expect(error.mock.calls[0][0].status).toBe(401);

      httpTesting.expectNone(protectedUrl);
    });

    it('should propagate a failed retried request', () => {
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      httpTesting.expectOne(protectedUrl).flush(
        {},
        {
          status: 403,
          statusText: 'Forbidden',
        },
      );

      expect(
        refreshMock.refreshAccessToken,
      ).toHaveBeenCalledTimes(1);

      expect(error.mock.calls[0][0].status).toBe(403);
    });
  });

  // --------------------------------------------------
  // Token handling
  // --------------------------------------------------

  describe('access token handling', () => {
    it('should retry using the refreshed access token', () => {
      http.get(protectedUrl).subscribe();

      const initial = httpTesting.expectOne(protectedUrl);

      expect(
        initial.request.headers.get('Authorization'),
      ).toBe(`Bearer ${originalToken}`);

      initial.flush({}, unauthorized);

      const retry = httpTesting.expectOne(protectedUrl);

      expect(
        retry.request.headers.get('Authorization'),
      ).toBe(`Bearer ${refreshedToken}`);

      retry.flush(user);
    });

    it('should not refresh without an original access token', () => {
      authStore.clearSession();

      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expect(error.mock.calls[0][0].status).toBe(401);
    });

    it('should not refresh if the current token was removed', () => {
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      const request = httpTesting.expectOne(protectedUrl);

      authStore.clearSession();

      request.flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expect(error.mock.calls[0][0].status).toBe(401);
    });

    it('should reuse an already refreshed token', () => {
      http.get(protectedUrl).subscribe();

      const initial = httpTesting.expectOne(protectedUrl);

      authStore.setAccessToken(refreshedToken);

      initial.flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      const retry = httpTesting.expectOne(protectedUrl);

      expect(
        retry.request.headers.get('Authorization'),
      ).toBe(`Bearer ${refreshedToken}`);

      retry.flush(user);
    });

    it('should reject a refresh token not matching the store', () => {
      refreshMock.refreshAccessToken.mockReturnValue(
        of('unexpected-token'),
      );

      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      expect(error).toHaveBeenCalledTimes(1);

      expect(error.mock.calls[0][0].message).toBe(
        'Authentication session changed',
      );

      httpTesting.expectNone(protectedUrl);
    });
  });

  // --------------------------------------------------
  // Request preservation
  // --------------------------------------------------

  describe('request preservation', () => {
    it('should preserve request headers during retry', () => {
      http.get(protectedUrl, {
        headers: {
          'X-Correlation-ID': 'request-123',
        },
      }).subscribe();

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      const retry = httpTesting.expectOne(protectedUrl);

      expect(
        retry.request.headers.get('X-Correlation-ID'),
      ).toBe('request-123');

      expect(
        retry.request.headers.get('Authorization'),
      ).toBe(`Bearer ${refreshedToken}`);

      retry.flush(user);
    });

    it('should preserve HTTP parameters during retry', () => {
      const url = `${apiUrl}/admin/users`;

      http.get(url, {
        params: {
          offset: 10,
          limit: 20,
        },
      }).subscribe();

      const initial = httpTesting.expectOne(
        request => request.url === url,
      );

      initial.flush({}, unauthorized);

      const retry = httpTesting.expectOne(
        request => request.url === url,
      );

      expect(retry.request.params.get('offset')).toBe('10');
      expect(retry.request.params.get('limit')).toBe('20');
      expect(retry.request.method).toBe('GET');

      retry.flush([]);
    });
  });

  // --------------------------------------------------
  // Authentication lifecycle
  // --------------------------------------------------

  describe('authentication lifecycle protection', () => {
    it('should not refresh during an authentication operation', () => {
      const operation = new Subject<void>();

      lifecycle.runExclusive(
        () => operation.asObservable(),
      ).subscribe();

      expect(lifecycle.busy()).toBe(true);

      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expect(error.mock.calls[0][0].status).toBe(401);

      operation.complete();

      expect(lifecycle.busy()).toBe(false);
    });

    it('should reject errors from an outdated generation', () => {
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      const request = httpTesting.expectOne(protectedUrl);

      lifecycle.invalidate();

      request.flush({}, unauthorized);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      expect(error.mock.calls[0][0].message).toBe(
        'Authentication session changed',
      );
    });

    it('should reject successful responses from an outdated generation', () => {
      const next = vi.fn();
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ next, error });

      const request = httpTesting.expectOne(protectedUrl);

      lifecycle.invalidate();

      request.flush(user);

      expect(next).not.toHaveBeenCalled();

      expect(error.mock.calls[0][0].message).toBe(
        'Authentication session changed',
      );
    });

    it('should reject a stale refresh after logout', () => {
      const pendingRefresh = new Subject<string>();
      const error = vi.fn();

      refreshMock.refreshAccessToken.mockReturnValue(
        pendingRefresh.asObservable(),
      );

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      lifecycle.invalidate();
      authStore.clearSession();

      pendingRefresh.next(refreshedToken);
      pendingRefresh.complete();

      expect(error).toHaveBeenCalledTimes(1);
      expect(authStore.accessToken()).toBeNull();
      expect(authStore.isAuthenticated()).toBe(false);

      httpTesting.expectNone(protectedUrl);
    });

    it('should preserve a newer login session when an old refresh finishes', () => {
      const pendingRefresh = new Subject<string>();
      const error = vi.fn();

      refreshMock.refreshAccessToken.mockReturnValue(
        pendingRefresh.asObservable(),
      );

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      lifecycle.invalidate();

      authStore.setSession(
        'new-session-token',
        {
          ...user,
          id: 'user-2',
          email: 'new@example.com',
        },
        ['admin'],
      );

      pendingRefresh.next(refreshedToken);
      pendingRefresh.complete();

      expect(error).toHaveBeenCalledTimes(1);

      expect(authStore.accessToken()).toBe(
        'new-session-token',
      );

      expect(authStore.user()?.id).toBe('user-2');
      expect(authStore.isAdmin()).toBe(true);

      httpTesting.expectNone(protectedUrl);
    });

    it('should reject retry when a lifecycle operation starts during refresh', () => {
      const pendingRefresh = new Subject<string>();
      const operation = new Subject<void>();

      refreshMock.refreshAccessToken.mockReturnValue(
        pendingRefresh.asObservable(),
      );

      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      lifecycle.runExclusive(
        () => operation.asObservable(),
      ).subscribe();

      authStore.setAccessToken(refreshedToken);

      pendingRefresh.next(refreshedToken);
      pendingRefresh.complete();

      expect(error).toHaveBeenCalledTimes(1);

      httpTesting.expectNone(protectedUrl);

      operation.complete();
    });

    it('should reject a retried response after session invalidation', () => {
      const next = vi.fn();
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ next, error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      const retry = httpTesting.expectOne(protectedUrl);

      lifecycle.invalidate();
      authStore.clearSession();

      retry.flush(user);

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledTimes(1);
    });
  });

  // --------------------------------------------------
  // Cross-tab session protection
  // --------------------------------------------------

  describe('cross-tab session protection', () => {
    it('should validate the session before dispatching a request', () => {
      http.get(protectedUrl).subscribe();

      expect(
        tabMock.assertCurrentSession,
      ).toHaveBeenCalled();

      httpTesting.expectOne(protectedUrl).flush(user);
    });

    it('should reject a request if the shared session already changed', () => {
      tabMock.assertCurrentSession.mockImplementation(
        () => {
          throw new Error(
            'Session changed in another browser tab',
          );
        },
      );

      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      expect(error).toHaveBeenCalledTimes(1);

      expect(error.mock.calls[0][0].message).toBe(
        'Session changed in another browser tab',
      );

      httpTesting.expectNone(protectedUrl);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();
    });

    it('should reject a 401 after a cross-tab session change', () => {
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      const request = httpTesting.expectOne(protectedUrl);

      tabMock.assertCurrentSession.mockImplementation(
        () => {
          throw new Error(
            'Session changed in another browser tab',
          );
        },
      );

      request.flush({}, unauthorized);

      expect(error).toHaveBeenCalledTimes(1);

      expect(
        refreshMock.refreshAccessToken,
      ).not.toHaveBeenCalled();

      httpTesting.expectNone(protectedUrl);
    });

    it('should reject a successful response after a cross-tab session change', () => {
      const next = vi.fn();
      const error = vi.fn();

      http.get(protectedUrl).subscribe({ next, error });

      const request = httpTesting.expectOne(protectedUrl);

      tabMock.assertCurrentSession.mockImplementation(
        () => {
          throw new Error(
            'Session changed in another browser tab',
          );
        },
      );

      request.flush(user);

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledTimes(1);
    });

    it('should reject a refresh retry after a cross-tab session change', () => {
      const pendingRefresh = new Subject<string>();

      refreshMock.refreshAccessToken.mockReturnValue(
        pendingRefresh.asObservable(),
      );

      const error = vi.fn();

      http.get(protectedUrl).subscribe({ error });

      httpTesting
        .expectOne(protectedUrl)
        .flush({}, unauthorized);

      tabMock.assertCurrentSession.mockImplementation(
        () => {
          throw new Error(
            'Session changed in another browser tab',
          );
        },
      );

      pendingRefresh.next(refreshedToken);
      pendingRefresh.complete();

      expect(error).toHaveBeenCalledTimes(1);

      httpTesting.expectNone(protectedUrl);
    });
  });
});