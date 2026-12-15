
import { TestBed } from '@angular/core/testing';

import {
  HttpErrorResponse,
  provideHttpClient,
} from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { AuthService } from './auth.service';

import { environment } from '../../../environments/environment';

import {
  LoginRequest,
  UserRegister,
  TokenResponse,
  LogoutResponse,
} from '../models/auth.model';

import {
  UserResponse,
  UserRolesResponse,
} from '../models/user.model';

const apiUrl = environment.apiUrl;

const mockCredentials: LoginRequest = {
  email: 'user@example.com',
  password: 'TestPassword123!',
};

const mockRegistration: UserRegister = {
  ...mockCredentials,
};

const mockUser: UserResponse = {
  id: 'user-001',
  email: 'user@example.com',
  is_active: true,
  created_at: '2026-12-10T00:00:00Z',
};

const mockToken: TokenResponse = {
  access_token: 'test-access-token',
  token_type: 'bearer',
  expires_in: 900,
};

const mockRoles: UserRolesResponse = {
  user_id: 'user-001',
  roles: ['user'],
};

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('Registration', () => {
    it('should send registration credentials and return an acknowledgement', () => {
      let response: { message: string } | undefined;

      service.register(mockRegistration).subscribe(
        result => {
          response = result;
        },
      );

      const request = http.expectOne(
        `${apiUrl}/auth/register`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.headers.get('X-CSRF-Intent')).toBe('1');
      expect(request.request.body).toEqual(
        mockRegistration,
      );

      expect(request.request.withCredentials).toBe(false);

      request.flush({ message: 'Registration request received' });

      expect(response).toEqual({ message: 'Registration request received' });
    });

    it.each([409, 422, 429])(
      'should propagate registration HTTP %s errors',
      (status) => {
        let receivedError: HttpErrorResponse | undefined;

        service.register(mockRegistration).subscribe({
          next: () => {
            throw new Error('Expected registration failure');
          },
          error: (error: HttpErrorResponse) => {
            receivedError = error;
          },
        });

        const request = http.expectOne(
          `${apiUrl}/auth/register`,
        );

        request.flush(
          { detail: 'Registration failed' },
          {
            status,
            statusText: 'Request failed',
          },
        );

        expect(receivedError?.status).toBe(status);
        expect(receivedError?.error).toEqual({
          detail: 'Registration failed',
        });
      },
    );
  });

  describe('Login', () => {
    it('should submit credentials using POST', () => {
      service.login(mockCredentials).subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/login`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.headers.get('X-CSRF-Intent')).toBe('1');
      expect(request.request.body).toEqual(
        mockCredentials,
      );

      request.flush(mockToken);
    });

    it('should enable credentials for login', () => {
      service.login(mockCredentials).subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/login`,
      );

      expect(request.request.withCredentials).toBe(true);

      request.flush(mockToken);
    });

    it('should return the access token response', () => {
      let response: TokenResponse | undefined;

      service.login(mockCredentials).subscribe(result => {
        response = result;
      });

      const request = http.expectOne(
        `${apiUrl}/auth/login`,
      );

      request.flush(mockToken);

      expect(response).toEqual(mockToken);
    });

    it.each([401, 403, 422, 429])(
      'should propagate login HTTP %s errors',
      (status) => {
        let receivedError: HttpErrorResponse | undefined;

        service.login(mockCredentials).subscribe({
          next: () => {
            throw new Error('Expected login failure');
          },
          error: (error: HttpErrorResponse) => {
            receivedError = error;
          },
        });

        const request = http.expectOne(
          `${apiUrl}/auth/login`,
        );

        request.flush(
          { detail: 'Authentication failed' },
          {
            status,
            statusText: 'Request failed',
          },
        );

        expect(receivedError?.status).toBe(status);
      },
    );

    it('should not place credentials in the request URL', () => {
      service.login(mockCredentials).subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/login`,
      );

      expect(request.request.urlWithParams).not.toContain(
        mockCredentials.email,
      );

      expect(request.request.urlWithParams).not.toContain(
        mockCredentials.password,
      );

      request.flush(mockToken);
    });
  });

  describe('Token refresh', () => {
    it('should send an empty POST request to the refresh endpoint', () => {
      service.refresh().subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/refresh`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toBeNull();

      request.flush(mockToken);
    });

    it('should include cookie credentials', () => {
      service.refresh().subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/refresh`,
      );

      expect(request.request.withCredentials).toBe(true);

      request.flush(mockToken);
    });

    it('should include the required CSRF intent header', () => {
      service.refresh().subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/refresh`,
      );

      expect(
        request.request.headers.get('X-CSRF-Intent'),
      ).toBe('1');

      request.flush(mockToken);
    });

    it('should configure a 10-second request timeout', () => {
      service.refresh().subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/refresh`,
      );

      expect(request.request.timeout).toBe(10_000);

      request.flush(mockToken);
    });

    it('should return the refreshed access token', () => {
      const refreshedToken: TokenResponse = {
        ...mockToken,
        access_token: 'refreshed-access-token',
      };

      let response: TokenResponse | undefined;

      service.refresh().subscribe(result => {
        response = result;
      });

      const request = http.expectOne(
        `${apiUrl}/auth/refresh`,
      );

      request.flush(refreshedToken);

      expect(response).toEqual(refreshedToken);
    });

    it.each([401, 403, 429, 500])(
      'should propagate refresh HTTP %s errors',
      (status) => {
        let receivedError: HttpErrorResponse | undefined;

        service.refresh().subscribe({
          next: () => {
            throw new Error('Expected refresh failure');
          },
          error: (error: HttpErrorResponse) => {
            receivedError = error;
          },
        });

        const request = http.expectOne(
          `${apiUrl}/auth/refresh`,
        );

        request.flush(
          { detail: 'Refresh failed' },
          {
            status,
            statusText: 'Request failed',
          },
        );

        expect(receivedError?.status).toBe(status);
      },
    );
  });

  describe('Logout', () => {
    it('should send an empty POST request', () => {
      service.logout().subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/logout`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toBeNull();

      request.flush({});
    });

    it('should include cookie credentials and CSRF intent', () => {
      service.logout().subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/logout`,
      );

      expect(request.request.withCredentials).toBe(true);

      expect(
        request.request.headers.get('X-CSRF-Intent'),
      ).toBe('1');

      request.flush({});
    });

    it('should return the logout response', () => {
      const expected: LogoutResponse = {
        message: 'Logged out successfully',
      };

      let response: LogoutResponse | undefined;

      service.logout().subscribe(result => {
        response = result;
      });

      const request = http.expectOne(
        `${apiUrl}/auth/logout`,
      );

      request.flush(expected);

      expect(response).toEqual(expected);
    });

    it.each([401, 403, 500])(
      'should propagate logout HTTP %s errors',
      (status) => {
        let receivedError: HttpErrorResponse | undefined;

        service.logout().subscribe({
          next: () => {
            throw new Error('Expected logout failure');
          },
          error: (error: HttpErrorResponse) => {
            receivedError = error;
          },
        });

        const request = http.expectOne(
          `${apiUrl}/auth/logout`,
        );

        request.flush(
          { detail: 'Logout failed' },
          {
            status,
            statusText: 'Request failed',
          },
        );

        expect(receivedError?.status).toBe(status);
      },
    );
  });

  describe('Current user', () => {
    it('should retrieve the current user using GET', () => {
      let response: UserResponse | undefined;

      service.me().subscribe(result => {
        response = result;
      });

      const request = http.expectOne(
        `${apiUrl}/auth/me`,
      );

      expect(request.request.method).toBe('GET');
      expect(request.request.body).toBeNull();

      request.flush(mockUser);

      expect(response).toEqual(mockUser);
    });

    it('should configure a 10-second request timeout', () => {
      service.me().subscribe();

      const request = http.expectOne(
        `${apiUrl}/auth/me`,
      );

      expect(request.request.timeout).toBe(10_000);

      request.flush(mockUser);
    });

    it('should propagate unauthorized responses', () => {
      let receivedError: HttpErrorResponse | undefined;

      service.me().subscribe({
        next: () => {
          throw new Error('Expected unauthorized response');
        },
        error: (error: HttpErrorResponse) => {
          receivedError = error;
        },
      });

      const request = http.expectOne(
        `${apiUrl}/auth/me`,
      );

      request.flush(
        { detail: 'Unauthorized' },
        {
          status: 401,
          statusText: 'Unauthorized',
        },
      );

      expect(receivedError?.status).toBe(401);
    });
  });

  describe('User roles', () => {
    it('should retrieve user roles using GET', () => {
      let response: UserRolesResponse | undefined;

      service.getRoles().subscribe(result => {
        response = result;
      });

      const request = http.expectOne(
        `${apiUrl}/users/me/roles`,
      );

      expect(request.request.method).toBe('GET');

      request.flush(mockRoles);

      expect(response).toEqual(mockRoles);
    });

    it('should configure a 10-second request timeout', () => {
      service.getRoles().subscribe();

      const request = http.expectOne(
        `${apiUrl}/users/me/roles`,
      );

      expect(request.request.timeout).toBe(10_000);

      request.flush(mockRoles);
    });

    it.each([401, 403])(
      'should propagate role retrieval HTTP %s errors',
      (status) => {
        let receivedError: HttpErrorResponse | undefined;

        service.getRoles().subscribe({
          next: () => {
            throw new Error('Expected role retrieval failure');
          },
          error: (error: HttpErrorResponse) => {
            receivedError = error;
          },
        });

        const request = http.expectOne(
          `${apiUrl}/users/me/roles`,
        );

        request.flush(
          { detail: 'Access denied' },
          {
            status,
            statusText: 'Request failed',
          },
        );

        expect(receivedError?.status).toBe(status);
      },
    );
  });

  describe('Network failures', () => {
    it('should propagate network errors during login', () => {
      let receivedError: HttpErrorResponse | undefined;

      service.login(mockCredentials).subscribe({
        next: () => {
          throw new Error('Expected network failure');
        },
        error: (error: HttpErrorResponse) => {
          receivedError = error;
        },
      });

      const request = http.expectOne(
        `${apiUrl}/auth/login`,
      );

      request.error(new ProgressEvent('error'));

      expect(receivedError?.status).toBe(0);
    });

    it('should propagate network errors during refresh', () => {
      let receivedError: HttpErrorResponse | undefined;

      service.refresh().subscribe({
        next: () => {
          throw new Error('Expected network failure');
        },
        error: (error: HttpErrorResponse) => {
          receivedError = error;
        },
      });

      const request = http.expectOne(
        `${apiUrl}/auth/refresh`,
      );

      request.error(new ProgressEvent('error'));

      expect(receivedError?.status).toBe(0);
    });
  });
});
