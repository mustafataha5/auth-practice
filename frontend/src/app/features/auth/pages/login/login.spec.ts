import { signal } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router,
} from '@angular/router';

import { HttpErrorResponse } from '@angular/common/http';

import {
  of,
  Subject,
  throwError,
} from 'rxjs';

import { vi } from 'vitest';

import { AuthFacade } from '../../../../core/facades/auth.facade';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let router: Router;

  const isBusy = signal(false);
  const isLoading = signal(false);
  const isAuthenticated = signal(false);

  const login = vi.fn();

  const route = {
    snapshot: {
      queryParamMap: convertToParamMap({}),
    },
  };

  const credentials = {
    email: 'user@example.com',
    password: 'SecurePassword2026!',
  };

  beforeEach(async () => {
    isBusy.set(false);
    isLoading.set(false);
    isAuthenticated.set(false);

    login.mockReset();
    login.mockReturnValue(of(undefined));

    route.snapshot.queryParamMap =
      convertToParamMap({});

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        {
          provide: AuthFacade,
          useValue: {
            pendingLogout: signal(null),
            isBusy,
            isLoading,
            isAuthenticated,
            login,
          },
        },
        {
          provide: ActivatedRoute,
          useValue: route,
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);

    vi.spyOn(
      router,
      'navigateByUrl',
    ).mockResolvedValue(true);

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function fillValidForm(): void {
    component.loginForm.setValue(credentials);
  }

  describe('Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('initializes with an empty form', () => {
      expect(component.loginForm.getRawValue()).toEqual({
        email: '',
        password: '',
      });

      expect(component.loginForm.invalid).toBe(true);
      expect(component.isSubmitting()).toBe(false);
      expect(component.errorMessage()).toBeNull();
      expect(component.showPassword()).toBe(false);
    });
  });

  describe('Form validation', () => {
    it.each([
      {
        email: '',
        password: '',
      },
      {
        email: 'invalid-email',
        password: 'ValidPassword123!',
      },
      {
        email: '',
        password: 'ValidPassword123!',
      },
      {
        email: 'user@example.com',
        password: '',
      },
    ])('rejects invalid credentials %j', value => {
      component.loginForm.setValue(value);

      component.submit();

      expect(login).not.toHaveBeenCalled();
      expect(component.loginForm.invalid).toBe(true);
      expect(component.email.touched).toBe(true);
      expect(component.password.touched).toBe(true);
      expect(component.isSubmitting()).toBe(false);
    });

    it('accepts valid credentials', () => {
      fillValidForm();

      expect(component.loginForm.valid).toBe(true);
    });
  });

  describe('Password visibility', () => {
    it('toggles password visibility', () => {
      expect(component.showPassword()).toBe(false);

      component.togglePassword();

      expect(component.showPassword()).toBe(true);

      component.togglePassword();

      expect(component.showPassword()).toBe(false);
    });
  });

  describe('Submission', () => {
    it('submits the correct credentials', () => {
      fillValidForm();

      component.submit();

      expect(login).toHaveBeenCalledTimes(1);
      expect(login).toHaveBeenCalledWith(credentials);
    });

    it('disables the form during submission', () => {
      const response = new Subject<void>();

      login.mockReturnValue(response);

      fillValidForm();
      component.submit();

      expect(component.isSubmitting()).toBe(true);
      expect(component.loginForm.disabled).toBe(true);
      expect(component.isBusy()).toBe(true);

      response.complete();

      expect(component.isSubmitting()).toBe(false);
      expect(component.loginForm.enabled).toBe(true);
    });

    it('prevents duplicate submissions', () => {
      const response = new Subject<void>();

      login.mockReturnValue(response);

      fillValidForm();

      component.submit();
      component.submit();

      expect(login).toHaveBeenCalledTimes(1);

      response.complete();
    });

    it('prevents submission while authentication is busy', () => {
      isBusy.set(true);

      fillValidForm();
      component.submit();

      expect(login).not.toHaveBeenCalled();
    });

    it('prevents submission while authentication is loading', () => {
      isLoading.set(true);

      fillValidForm();
      component.submit();

      expect(login).not.toHaveBeenCalled();
    });
  });

  describe('Successful authentication', () => {
    beforeEach(() => {
      isAuthenticated.set(true);
    });

    it('redirects to dashboard by default', () => {
      fillValidForm();

      component.submit();

      expect(router.navigateByUrl).toHaveBeenCalledWith(
        '/dashboard',
        {
          replaceUrl: true,
        },
      );
    });

    it.each([
      '/dashboard',
      '/profile',
      '/admin',
      '/admin/users',
    ])('preserves allowed return URL %s', returnUrl => {
      route.snapshot.queryParamMap =
        convertToParamMap({ returnUrl });

      fillValidForm();
      component.submit();

      expect(router.navigateByUrl).toHaveBeenCalledWith(
        returnUrl,
        {
          replaceUrl: true,
        },
      );
    });

    it.each([
      'https://example.com',
      '//example.com',
      'javascript:alert(1)',
      '/unknown',
    ])('rejects unsafe return URL %s', returnUrl => {
      route.snapshot.queryParamMap =
        convertToParamMap({ returnUrl });

      fillValidForm();
      component.submit();

      expect(router.navigateByUrl).toHaveBeenCalledWith(
        '/dashboard',
        {
          replaceUrl: true,
        },
      );
    });

    it('clears the password after successful login', () => {
      fillValidForm();

      component.submit();

      expect(component.password.value).toBe('');
    });

    it('hides the password after successful login', () => {
      fillValidForm();
      component.showPassword.set(true);

      component.submit();

      expect(component.showPassword()).toBe(false);
    });
  });

  describe('Authentication failure', () => {
    it.each([
      400,
      401,
      403,
      429,
      500,
      0,
    ])('handles HTTP error %s', status => {
      login.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
            error: {
              detail: 'Authentication failed',
            },
          }),
        ),
      );

      fillValidForm();
      component.submit();

      expect(component.errorMessage()).toEqual(
        expect.any(String),
      );

      expect(component.errorMessage()?.length)
        .toBeGreaterThan(0);

      expect(component.isSubmitting()).toBe(false);
      expect(component.loginForm.enabled).toBe(true);

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();
    });

    it('handles unexpected errors', () => {
      login.mockReturnValue(
        throwError(() =>
          new Error('Unexpected error'),
        ),
      );

      fillValidForm();
      component.submit();

      expect(component.errorMessage()).toBeTruthy();
      expect(component.isSubmitting()).toBe(false);
      expect(component.loginForm.enabled).toBe(true);
    });

    it('clears the previous error when retrying', () => {
      const response = new Subject<void>();

      login.mockReturnValue(response);

      component.errorMessage.set('Previous error');

      fillValidForm();
      component.submit();

      expect(component.errorMessage()).toBeNull();

      response.complete();
    });

    it('does not navigate if the session changed during login', () => {
      isAuthenticated.set(false);

      fillValidForm();
      component.submit();

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();

      expect(component.errorMessage()).toBe(
        'Your session has changed. Please sign in again.',
      );

      expect(component.isSubmitting()).toBe(false);
      expect(component.loginForm.enabled).toBe(true);
    });
  });

  describe('Logout failure warning', () => {
    it('dismisses the logout failure warning', () => {
      component.logoutFailed.set(true);

      component.dismissLogoutWarning();

      expect(component.logoutFailed()).toBe(false);
    });
  });

  describe('Lifecycle cleanup', () => {
    it('unsubscribes from an ongoing login when destroyed', () => {
      const response = new Subject<void>();

      login.mockReturnValue(response);

      fillValidForm();
      component.submit();

      expect(response.observed).toBe(true);

      fixture.destroy();

      expect(response.observed).toBe(false);
      expect(component.isSubmitting()).toBe(false);
    });
  });
});