
const ALLOWED_RETURN_URLS = new Set([
  '/dashboard',
  '/profile',
  '/admin',
  '/admin/users',
]);

const DEFAULT_RETURN_URL = '/dashboard';

export function getSafeReturnUrl(
  returnUrl: string | null | undefined,
): string {
  if (!returnUrl || !ALLOWED_RETURN_URLS.has(returnUrl)) {
    return DEFAULT_RETURN_URL;
  }

  return returnUrl;
}
