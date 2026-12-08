import {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';

export function passwordMatchValidator(
  passwordField = 'password',
  confirmField = 'confirmPassword',
): ValidatorFn {
  return (
    control: AbstractControl,
  ): ValidationErrors | null => {

    const password = control.get(passwordField)?.value;
    const confirmation = control.get(confirmField)?.value;

    if (!password || !confirmation) {
      return null;
    }

    return password === confirmation
      ? null
      : { passwordMismatch: true };
  };
}