import { HttpErrorResponse } from '@angular/common/http';

export class SessionStorageUnavailableError extends Error {}

export type AuthOperation = 'login' | 'register';

export function getAuthErrorMessage(
  error: unknown,
  operation: AuthOperation,
): string {
  if (error instanceof SessionStorageUnavailableError) {
    return 'Allow site storage and reload this page to sign in.';
  }

  if (!(error instanceof HttpErrorResponse)) {
    return 'Unable to complete authentication. Please try again.';
  }

  switch (error.status) {
    case 0:
      return 'Unable to connect to the server. Check your connection.';

    case 400:
    case 422:
      if (operation === 'register' && error.status === 422 &&
          Array.isArray(error.error?.detail) &&
          error.error.detail.some((item: { type?: string }) => item?.type === 'common_password')) {
        return 'Choose a less common password.';
      }
      return 'Please check the information you entered.';

    case 401:
    case 403:
      return operation === 'login'
        ? 'Invalid email or password.'
        : 'Unable to create your account.';

    case 409:
      return 'Unable to create an account with these details.';

    case 429:
      return 'Too many requests. Please wait before trying again.';

    case 500:
    case 502:
    case 503:
    case 504:
      return 'The service is temporarily unavailable. Please try again later.';

    default:
      return 'Something went wrong. Please try again.';
  }
}