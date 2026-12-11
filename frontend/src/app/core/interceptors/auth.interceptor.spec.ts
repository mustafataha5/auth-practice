
import { TestBed } from '@angular/core/testing';

import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { vi } from 'vitest';

import { authInterceptor } from './auth.interceptor';
import { AuthStore } from '../stores/auth.store';

import { UserResponse } from '../models/user.model';
import { environment } from '../../../environments/environment';

const apiUrl = environment.apiUrl.replace(/\/+$/, '');

const accessToken = 'test-access-token';

const mockUser: UserResponse = {
  id: 'user-001',
  email: 'user@example.com',
  is_active: true,
  created_at: '2026-12-10T00:00:00Z',
};

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let store: AuthStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([authInterceptor]),
        ),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    store = TestBed.inject(AuthStore);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function establishSession(): void {
    store.setSession(
      accessToken,
      mockUser,
      ['user'],
    );
  }

  describe('Bearer token attachment', () => {
    it.each([
      '/auth/me',
      '/users/me/roles',
      '/admin/users',
      '/admin/stats',
    ])(
      'should attach the access token to %s',
      (endpoint) => {
        establishSession();

        const url = `${apiUrl}${endpoint}`;

        http.get(url).subscribe();

        const request = httpMock.expectOne(url);

        expect(
          request.request.headers.get('Authorization'),
        ).toBe(`Bearer ${accessToken}`);

        request.flush({});
      },
    );

    it('should attach a token before the session is fully authenticated', () => {
      store.setAccessToken(accessToken);

      expect(store.isAuthenticated()).toBe(false);

      const url = `${apiUrl}/auth/me`;

      http.get(url).subscribe();

      const request = httpMock.expectOne(url);

      expect(
        request.request.headers.get('Authorization'),
      ).toBe(`Bearer ${accessToken}`);

      request.flush(mockUser);
    });

    it('should not attach an authorization header without an access token', () => {
      const url = `${apiUrl}/auth/me`;

      http.get(url).subscribe();

      const request = httpMock.expectOne(url);

      expect(
        request.request.headers.has('Authorization'),
      ).toBe(false);

      request.flush({});
    });

    it('should not attach an empty access token', () => {
      store.setAccessToken('');

      const url = `${apiUrl}/auth/me`;

      http.get(url).subscribe();

      const request = httpMock.expectOne(url);

      expect(
        request.request.headers.has('Authorization'),
      ).toBe(false);

      request.flush({});
    });
  });

  describe('Public and cookie-based endpoints', () => {
    const publicEndpoints = [
      '/auth/register',
      '/auth/login',
      '/auth/refresh',
      '/auth/logout',
    ];

    it.each(publicEndpoints)(
      'should not attach an access token to %s',
      (endpoint) => {
        establishSession();

        const url = `${apiUrl}${endpoint}`;

        http.post(url, null).subscribe();

        const request = httpMock.expectOne(url);

        expect(
          request.request.headers.has('Authorization'),
        ).toBe(false);

        request.flush({});
      },
    );

    it.each(publicEndpoints)(
      'should exclude %s when query parameters are present',
      (endpoint) => {
        establishSession();

        const url = `${apiUrl}${endpoint}`;

        http.post(url, null, {
          params: {
            source: 'test',
          },
        }).subscribe();

        const request = httpMock.expectOne(
          `${url}?source=test`,
        );

        expect(
          request.request.headers.has('Authorization'),
        ).toBe(false);

        request.flush({});
      },
    );

    it('should preserve cookie credentials and the CSRF intent header', () => {
      establishSession();

      const url = `${apiUrl}/auth/refresh`;

      http.post(url, null, {
        withCredentials: true,
        headers: {
          'X-CSRF-Intent': '1',
        },
      }).subscribe();

      const request = httpMock.expectOne(url);

      expect(
        request.request.withCredentials,
      ).toBe(true);

      expect(
        request.request.headers.get('X-CSRF-Intent'),
      ).toBe('1');

      expect(
        request.request.headers.has('Authorization'),
      ).toBe(false);

      request.flush({});
    });
  });

  describe('API scope and token isolation', () => {
    it.each([
      'https://external.example/auth/me',
      'https://external.example/api/v1/auth/me',
      '//external.example/api/v1/auth/me',
      '/assets/config.json',
      '/health',
      '/api/v2/auth/me',
    ])(
      'should not expose the access token to %s',
      (url) => {
        establishSession();

        http.get(url).subscribe();

        const request = httpMock.expectOne(url);

        expect(
          request.request.headers.has('Authorization'),
        ).toBe(false);

        request.flush({});
      },
    );

    it.each([
      `${apiUrl}-malicious/auth/me`,
      `${apiUrl}0/auth/me`,
      `${apiUrl}2/auth/me`,
    ])(
      'should reject a deceptive API prefix: %s',
      (url) => {
        establishSession();

        http.get(url).subscribe();

        const request = httpMock.expectOne(url);

        expect(
          request.request.headers.has('Authorization'),
        ).toBe(false);

        request.flush({});
      },
    );

    it('should preserve a caller-provided authorization header on an external request', () => {
      establishSession();

      const url = 'https://external.example/resource';

      http.get(url, {
        headers: {
          Authorization: 'Basic external-credentials',
        },
      }).subscribe();

      const request = httpMock.expectOne(url);

      expect(
        request.request.headers.get('Authorization'),
      ).toBe('Basic external-credentials');

      request.flush({});
    });
  });

  describe('Request integrity', () => {
    it('should preserve existing request headers', () => {
      establishSession();

      const url = `${apiUrl}/auth/me`;

      const headers = new HttpHeaders({
        Accept: 'application/json',
        'X-Request-ID': 'request-001',
      });

      http.get(url, { headers }).subscribe();

      const request = httpMock.expectOne(url);

      expect(
        request.request.headers.get('Accept'),
      ).toBe('application/json');

      expect(
        request.request.headers.get('X-Request-ID'),
      ).toBe('request-001');

      expect(
        request.request.headers.get('Authorization'),
      ).toBe(`Bearer ${accessToken}`);

      request.flush({});
    });

    it('should preserve the HTTP method and request body', () => {
      establishSession();

      const url = `${apiUrl}/test-resource`;

      const payload = {
        name: 'example',
        active: true,
      };

      http.post(url, payload).subscribe();

      const request = httpMock.expectOne(url);

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(payload);

      expect(
        request.request.headers.get('Authorization'),
      ).toBe(`Bearer ${accessToken}`);

      request.flush({});
    });

    it('should preserve protected API query parameters', () => {
      establishSession();

      const url = `${apiUrl}/admin/users`;

      http.get(url, {
        params: {
          offset: 0,
          limit: 20,
        },
      }).subscribe();

      const request = httpMock.expectOne(
        `${url}?offset=0&limit=20`,
      );

      expect(
        request.request.params.get('offset'),
      ).toBe('0');

      expect(
        request.request.params.get('limit'),
      ).toBe('20');

      expect(
        request.request.headers.get('Authorization'),
      ).toBe(`Bearer ${accessToken}`);

      request.flush({});
    });

    it('should use the application access token for protected requests', () => {
      establishSession();

      const url = `${apiUrl}/auth/me`;

      http.get(url, {
        headers: {
          Authorization: 'Bearer obsolete-token',
        },
      }).subscribe();

      const request = httpMock.expectOne(url);

      expect(
        request.request.headers.get('Authorization'),
      ).toBe(`Bearer ${accessToken}`);

      request.flush({});
    });
  });

  describe('Session state changes', () => {
    it('should use the latest access token for subsequent requests', () => {
      establishSession();

      const url = `${apiUrl}/auth/me`;

      http.get(url).subscribe();

      const first = httpMock.expectOne(url);

      expect(
        first.request.headers.get('Authorization'),
      ).toBe(`Bearer ${accessToken}`);

      first.flush({});

      store.setAccessToken('refreshed-access-token');

      http.get(url).subscribe();

      const second = httpMock.expectOne(url);

      expect(
        second.request.headers.get('Authorization'),
      ).toBe('Bearer refreshed-access-token');

      second.flush({});
    });

    it('should stop attaching tokens after session clearing', () => {
      establishSession();

      const url = `${apiUrl}/auth/me`;

      http.get(url).subscribe();

      const first = httpMock.expectOne(url);

      expect(
        first.request.headers.has('Authorization'),
      ).toBe(true);

      first.flush({});

      store.clearSession();

      http.get(url).subscribe();

      const second = httpMock.expectOne(url);

      expect(
        second.request.headers.has('Authorization'),
      ).toBe(false);

      second.flush({});
    });
  });

  describe('HTTP error propagation', () => {
    it.each([401, 403, 404, 429, 500])(
      'should propagate HTTP %s responses',
      (status) => {
        establishSession();

        const url = `${apiUrl}/auth/me`;

        const error = vi.fn();

        http.get(url).subscribe({ error });

        const request = httpMock.expectOne(url);

        request.flush(
          { detail: 'Request failed' },
          {
            status,
            statusText: 'Request failed',
          },
        );

        expect(error).toHaveBeenCalledTimes(1);

        expect(
          error.mock.calls[0][0],
        ).toBeInstanceOf(HttpErrorResponse);

        expect(
          error.mock.calls[0][0].status,
        ).toBe(status);
      },
    );
  });

  describe('URL normalization security regressions', () => {
    it.each([
      `${apiUrl}/../outside-api`,
      `${apiUrl}/%2e%2e/outside-api`,
    ])(
      'should not attach a token to a path escaping the API prefix: %s',
      (url) => {
        establishSession();

        http.get(url).subscribe();

        const request = httpMock.expectOne(url);

        const authorization =
          request.request.headers.get('Authorization');

        request.flush({});

        expect(authorization).toBeNull();
      },
    );

    it.each([
      `${apiUrl}/auth/login/`,
      `${apiUrl}/auth/refresh/`,
      `${apiUrl}/auth/logout/`,
      `${apiUrl}/auth/register/`,
    ])(
      'should exclude authentication endpoints with trailing slashes: %s',
      (url) => {
        establishSession();

        http.post(url, null).subscribe();

        const request = httpMock.expectOne(url);

        const authorization =
          request.request.headers.get('Authorization');

        request.flush({});

        expect(authorization).toBeNull();
      },
    );
  });
});
