import { signal } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';

import {
  of,
  Subject,
  throwError,
} from 'rxjs';

import { vi } from 'vitest';

import { AuthFacade } from '../../../../core/facades/auth.facade';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let router: Router;

  const isBusy = signal(false);
  const isLoading = signal(false);

  const register = vi.fn();

  const validForm = {
    email: 'user@example.com',
    password: 'SecurePassword2026!',
    confirmPassword: 'SecurePassword2026!',
  };

  beforeEach(async () => {
    isBusy.set(false);
    isLoading.set(false);

    register.mockReset();
    register.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideRouter([]),
        {
          provide: AuthFacade,
          useValue: {
            isBusy,
            isLoading,
            register,
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);

    vi.spyOn(
      router,
      'navigate',
    ).mockResolvedValue(true);

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function fillValidForm(): void {
    component.registerForm.setValue(validForm);
  }

  describe('Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('initializes with an empty registration form', () => {
      expect(component.registerForm.getRawValue()).toEqual({
        email: '',
        password: '',
        confirmPassword: '',
      });

      expect(component.registerForm.invalid).toBe(true);
      expect(component.isSubmitting()).toBe(false);
      expect(component.registrationCompleted()).toBe(false);
      expect(component.errorMessage()).toBeNull();
      expect(component.showPassword()).toBe(false);
      expect(component.showConfirmPassword()).toBe(false);
    });
  });

  describe('Form validation', () => {
    it.each([
      {
        ...validForm,
        email: '',
      },
      {
        ...validForm,
        email: 'invalid-email',
      },
      {
        ...validForm,
        password: '',
        confirmPassword: '',
      },
      {
        ...validForm,
        password: 'a'.repeat(14),
        confirmPassword: 'a'.repeat(14),
      },
      {
        ...validForm,
        password: 'a'.repeat(129),
        confirmPassword: 'a'.repeat(129),
      },
      {
        ...validForm,
        confirmPassword: '',
      },
      {
        ...validForm,
        confirmPassword: 'DifferentPassword123!',
      },
    ])('rejects invalid registration data %j', value => {
      component.registerForm.setValue(value);

      component.submit();

      expect(component.registerForm.invalid).toBe(true);
      expect(register).not.toHaveBeenCalled();

      expect(component.email.touched).toBe(true);
      expect(component.password.touched).toBe(true);
      expect(component.confirmPassword.touched).toBe(true);

      expect(component.isSubmitting()).toBe(false);
    });

    it('accepts valid registration data', () => {
      fillValidForm();

      expect(component.registerForm.valid).toBe(true);
    });

    it.each([
      15,
      128,
    ])('accepts a password containing %s characters', length => {
      const password = 'a'.repeat(length);

      component.registerForm.setValue({
        email: validForm.email,
        password,
        confirmPassword: password,
      });

      expect(component.registerForm.valid).toBe(true);
    });
  });

  describe('Password feedback', () => {
    it.each([
      {
        length: 0,
        score: 0,
        feedback: '',
        color: 'bg-slate-200',
      },
      {
        length: 14,
        score: 1,
        feedback: 'Too short',
        color: 'bg-red-500',
      },
      {
        length: 15,
        score: 2,
        feedback: 'Minimum length met',
        color: 'bg-amber-500',
      },
      {
        length: 19,
        score: 2,
        feedback: 'Minimum length met',
        color: 'bg-amber-500',
      },
      {
        length: 20,
        score: 3,
        feedback: 'Good password length',
        color: 'bg-blue-500',
      },
      {
        length: 23,
        score: 3,
        feedback: 'Good password length',
        color: 'bg-blue-500',
      },
      {
        length: 24,
        score: 4,
        feedback: 'Excellent password length',
        color: 'bg-green-500',
      },
      {
        length: 128,
        score: 4,
        feedback: 'Excellent password length',
        color: 'bg-green-500',
      },
      {
        length: 129,
        score: 4,
        feedback: 'Maximum length exceeded',
        color: 'bg-red-500',
      },
    ])(
      'provides password feedback for $length characters',
      ({ length, score, feedback, color }) => {
        component.password.setValue(
          'a'.repeat(length),
        );

        expect(component.passwordScore()).toBe(score);
        expect(component.passwordFeedback()).toBe(feedback);
        expect(component.passwordColor()).toBe(color);
      },
    );
  });

  describe('Password visibility', () => {
    it('toggles password visibility', () => {
      component.togglePassword();

      expect(component.showPassword()).toBe(true);

      component.togglePassword();

      expect(component.showPassword()).toBe(false);
    });

    it('toggles confirmation password visibility', () => {
      component.toggleConfirmPassword();

      expect(component.showConfirmPassword()).toBe(true);

      component.toggleConfirmPassword();

      expect(component.showConfirmPassword()).toBe(false);
    });

    it('controls password visibility independently', () => {
      component.togglePassword();

      expect(component.showPassword()).toBe(true);
      expect(component.showConfirmPassword()).toBe(false);
    });
  });

  describe('Submission', () => {
    it('submits only the required registration fields', () => {
      fillValidForm();

      component.submit();

      expect(register).toHaveBeenCalledTimes(1);

      expect(register).toHaveBeenCalledWith({
        email: validForm.email,
        password: validForm.password,
      });
    });

    it('disables the form during submission', () => {
      const response = new Subject<void>();

      register.mockReturnValue(response);

      fillValidForm();
      component.submit();

      expect(component.isSubmitting()).toBe(true);
      expect(component.registerForm.disabled).toBe(true);
      expect(component.isBusy()).toBe(true);

      response.complete();

      expect(component.isSubmitting()).toBe(false);
      expect(component.registerForm.enabled).toBe(true);
    });

    it('prevents duplicate submissions', () => {
      const response = new Subject<void>();

      register.mockReturnValue(response);

      fillValidForm();

      component.submit();
      component.submit();

      expect(register).toHaveBeenCalledTimes(1);

      response.complete();
    });

    it('prevents submission while authentication is busy', () => {
      isBusy.set(true);

      fillValidForm();
      component.submit();

      expect(register).not.toHaveBeenCalled();
    });

    it('prevents submission while authentication is loading', () => {
      isLoading.set(true);

      fillValidForm();
      component.submit();

      expect(register).not.toHaveBeenCalled();
    });

    it('prevents submission after registration is completed', () => {
      component.registrationCompleted.set(true);

      fillValidForm();
      component.submit();

      expect(register).not.toHaveBeenCalled();
    });
  });

  describe('Successful registration', () => {
    it('marks registration as completed', () => {
      fillValidForm();

      component.submit();

      expect(component.registrationCompleted()).toBe(true);
      expect(component.isSubmitting()).toBe(false);
      expect(component.errorMessage()).toBeNull();
    });

    it('clears all form values after registration', () => {
      fillValidForm();

      component.submit();

      expect(component.registerForm.getRawValue()).toEqual({
        email: '',
        password: '',
        confirmPassword: '',
      });
    });

    it('hides both passwords after registration', () => {
      fillValidForm();

      component.showPassword.set(true);
      component.showConfirmPassword.set(true);

      component.submit();

      expect(component.showPassword()).toBe(false);
      expect(component.showConfirmPassword()).toBe(false);
    });

    it('keeps the form disabled after successful registration', () => {
      fillValidForm();

      component.submit();

      expect(component.registrationCompleted()).toBe(true);
      expect(component.registerForm.disabled).toBe(true);
    });

    it('does not automatically navigate after registration', () => {
      fillValidForm();

      component.submit();

      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('navigates to login when requested', () => {
      component.goToLogin();

      expect(router.navigate).toHaveBeenCalledWith(
        ['/login'],
        {
          replaceUrl: true,
        },
      );
    });
  });

  describe('Registration failure', () => {
    it.each([
      0,
      400,
      403,
      409,
      422,
      429,
      500,
    ])('handles HTTP error %s', status => {
      register.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
            error: {
              detail: 'Registration failed',
            },
          }),
        ),
      );

      fillValidForm();
      component.submit();

      expect(component.errorMessage()).toBeTruthy();
      expect(component.registrationCompleted()).toBe(false);
      expect(component.isSubmitting()).toBe(false);
      expect(component.registerForm.enabled).toBe(true);

      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('counts Unicode code points like the registration API', () => {
      component.password.setValue('🌱'.repeat(14));
      expect(component.password.hasError('minlength')).toBe(true);
      component.password.setValue('🌱'.repeat(128));
      expect(component.password.valid).toBe(true);
    });

    it('explains a blocked password without rendering raw API messages', () => {
      register.mockReturnValue(throwError(() => new HttpErrorResponse({
        status: 422,
        error: { detail: [{ type: 'common_password' }] },
      })));
      fillValidForm();
      component.submit();
      expect(component.errorMessage()).toBe('Choose a less common password.');
    });

    it('handles unexpected errors', () => {
      register.mockReturnValue(
        throwError(() => new Error('Unexpected error')),
      );

      fillValidForm();
      component.submit();

      expect(component.errorMessage()).toBeTruthy();
      expect(component.registrationCompleted()).toBe(false);
      expect(component.isSubmitting()).toBe(false);
      expect(component.registerForm.enabled).toBe(true);
    });

    it('clears the previous error when retrying', () => {
      const response = new Subject<void>();

      register.mockReturnValue(response);

      component.errorMessage.set('Previous error');

      fillValidForm();
      component.submit();

      expect(component.errorMessage()).toBeNull();

      response.complete();
    });

    it('clears an existing error on request', () => {
      component.errorMessage.set('Registration failed');

      component.clearError();

      expect(component.errorMessage()).toBeNull();
    });
  });

  describe('Lifecycle cleanup', () => {
    it('unsubscribes from ongoing registration when destroyed', () => {
      const response = new Subject<void>();

      register.mockReturnValue(response);

      fillValidForm();
      component.submit();

      expect(response.observed).toBe(true);

      fixture.destroy();

      expect(response.observed).toBe(false);
      expect(component.isSubmitting()).toBe(false);
    });
  });
});