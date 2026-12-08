import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import {
  Router,
  RouterLink,
} from '@angular/router';

import {
  takeUntilDestroyed,
  toSignal,
} from '@angular/core/rxjs-interop';

import { finalize } from 'rxjs';

import {
  AuthFacade,
} from '../../../../core/facades/auth.facade';

import {
  getAuthErrorMessage,
} from '../../../../core/utils/auth-error';

import {
  passwordMatchValidator,
} from '../../../../core/validators/password-match.validator';

@Component({
  selector: 'app-register',
  imports: [
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './register.html',
  styleUrl: './register.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {

  // Dependencies
  private readonly fb = inject(FormBuilder);
  private readonly authFacade = inject(AuthFacade);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // UI state
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  readonly isSubmitting = signal(false);
  readonly registrationCompleted = signal(false);

  readonly errorMessage = signal<string | null>(null);

  readonly isBusy = computed(
    () =>
      this.isSubmitting() ||
      this.authFacade.isBusy() ||
      this.authFacade.isLoading(),
  );

  // Registration form
  readonly registerForm = this.fb.nonNullable.group(
    {
      email: [
        '',
        [
          Validators.required,
          Validators.email,
        ],
      ],

      password: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.maxLength(128),
        ],
      ],

      confirmPassword: [
        '',
        [
          Validators.required,
        ],
      ],
    },
    {
      validators: passwordMatchValidator(),
    },
  );

  // Form controls
  get email() {
    return this.registerForm.controls.email;
  }

  get password() {
    return this.registerForm.controls.password;
  }

  get confirmPassword() {
    return this.registerForm.controls.confirmPassword;
  }

  // Convert reactive form value into a Signal
  private readonly passwordValue = toSignal(
    this.password.valueChanges,
    { initialValue: '' },
  );

  // Password length feedback
  readonly passwordScore = computed(() => {
    const length = this.passwordValue().length;

    if (length === 0) return 0;
    if (length < 8) return 1;
    if (length < 12) return 2;
    if (length < 16) return 3;

    return 4;
  });

  readonly passwordFeedback = computed(() => {
    const length = this.passwordValue().length;

    if (length > 128) {
      return 'Maximum length exceeded';
    }

    switch (this.passwordScore()) {
      case 0:
        return '';

      case 1:
        return 'Too short';

      case 2:
        return 'Minimum length met';

      case 3:
        return 'Good password length';

      default:
        return 'Excellent password length';
    }
  });

  readonly passwordColor = computed(() => {
    if (this.passwordValue().length > 128) {
      return 'bg-red-500';
    }

    switch (this.passwordScore()) {
      case 1:
        return 'bg-red-500';

      case 2:
        return 'bg-amber-500';

      case 3:
        return 'bg-blue-500';

      case 4:
        return 'bg-green-500';

      default:
        return 'bg-slate-200';
    }
  });

  // Password visibility
  togglePassword(): void {
    this.showPassword.update(value => !value);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update(value => !value);
  }

  clearError(): void {
    this.errorMessage.set(null);
  }

  // Registration
  submit(): void {
    if (this.isBusy() || this.registrationCompleted()) {
      return;
    }

    this.errorMessage.set(null);

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const { email, password } =
      this.registerForm.getRawValue();

    this.isSubmitting.set(true);
    this.registerForm.disable();

    this.authFacade.register({
      email,
      password,
    }).pipe(
      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.isSubmitting.set(false);

        if (!this.registrationCompleted()) {
          this.registerForm.enable();
        }
      }),
    ).subscribe({

      next: () => {
        this.registrationCompleted.set(true);

        this.registerForm.reset();
        this.showPassword.set(false);
        this.showConfirmPassword.set(false);
      },

      error: (error: unknown) => {
        this.errorMessage.set(
          getAuthErrorMessage(error, 'register'),
        );
      },

    });
  }

  goToLogin(): void {
    void this.router.navigate(
      ['/login'],
      { replaceUrl: true },
    );
  }
}