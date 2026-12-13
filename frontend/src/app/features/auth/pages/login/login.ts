import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  linkedSignal,
  inject,
  signal,
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink,
} from '@angular/router';

import {
  takeUntilDestroyed,
} from '@angular/core/rxjs-interop';

import { finalize } from 'rxjs';

import {
  AuthFacade,
} from '../../../../core/facades/auth.facade';

import {
  getAuthErrorMessage,
} from '../../../../core/utils/auth-error';

import {
  getSafeReturnUrl,
} from '../../../../core/utils/return-url';
import { Icon } from '../../../../shared/components/icon/icon';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Icon
],
  templateUrl: './login.html',
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  // Dependencies
  private readonly fb = inject(FormBuilder);
  protected readonly authFacade = inject(AuthFacade);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  // Local UI state
  readonly showPassword = signal(false);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  // Derived state
  readonly isBusy = computed(
    () =>
      this.isSubmitting() ||
      this.authFacade.isBusy() ||
      this.authFacade.isLoading(),
  );
  private readonly untrackedFailure = !this.authFacade.pendingLogout() &&
    this.router.currentNavigation()?.extras.state?.['logoutFailed'] === true;

  readonly logoutFailed = linkedSignal(() =>
    !!this.authFacade.pendingLogout() || this.untrackedFailure
  );
  // Reactive form
  readonly loginForm = this.fb.nonNullable.group({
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
      ],
    ],
  });

  // Form controls
  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }

  togglePassword(): void {
    this.showPassword.update(value => !value);
  }

  clearError(): void {
    this.errorMessage.set(null);
  }

  submit(): void {
    if (this.isBusy()) {
      return;
    }

    this.errorMessage.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const credentials = this.loginForm.getRawValue();

    const returnUrl = getSafeReturnUrl(
      this.route.snapshot.queryParamMap.get('returnUrl'),
    );

    this.isSubmitting.set(true);
    this.loginForm.disable();

    this.authFacade.login(credentials).pipe(
      takeUntilDestroyed(this.destroyRef),

      finalize(() => {
        this.isSubmitting.set(false);
        this.loginForm.enable();
      }),
    ).subscribe({
      next: () => {
        this.password.reset();
        this.showPassword.set(false);

        if (!this.authFacade.isAuthenticated()) {
          this.errorMessage.set(
            'Your session has changed. Please sign in again.',
          );
          return;
        }

        void this.router.navigateByUrl(
          returnUrl,
          { replaceUrl: true },
        );
      },

      error: (error: unknown) => {
        this.errorMessage.set(
          getAuthErrorMessage(error, 'login'),
        );
      },
    });
  }
  dismissLogoutWarning(): void {
  this.logoutFailed.set(false);
}
}