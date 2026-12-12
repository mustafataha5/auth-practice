import { getSafeReturnUrl } from './return-url';

describe('getSafeReturnUrl', () => {
  describe('Allowed internal routes', () => {
    it.each([
      '/dashboard',
      '/profile',
      '/admin',
      '/admin/users',
    ])('allows %s', (url) => {
      expect(getSafeReturnUrl(url)).toBe(url);
    });
  });

  describe('Missing and invalid values', () => {
    it.each([
      null,
      undefined,
      '',
      ' ',
    ])('returns dashboard for %s', (url) => {
      expect(getSafeReturnUrl(url)).toBe('/dashboard');
    });
  });

  describe('External URL protection', () => {
    it.each([
      'https://example.com',
      'http://example.com',
      '//example.com',
      '///example.com',
      'https://example.com/profile',
      'javascript:alert(1)',
      'data:text/html,example',
      'ftp://example.com',
    ])('rejects external URL %s', (url) => {
      expect(getSafeReturnUrl(url)).toBe('/dashboard');
    });
  });

  describe('Encoded and malformed URLs', () => {
    it.each([
      '%2F%2Fexample.com',
      '%252F%252Fexample.com',
      '/%2Fexample.com',
      '/%5Cexample.com',
      '\\\\example.com',
      '/\\example.com',
      ' /profile',
      '/profile ',
      '\t/profile',
      '\n/profile',
    ])('rejects malformed URL %j', (url) => {
      expect(getSafeReturnUrl(url)).toBe('/dashboard');
    });
  });

  describe('Non-allowlisted internal routes', () => {
    it.each([
      '/',
      '/login',
      '/register',
      '/logout',
      '/403',
      '/404',
      '/unknown',
      '/admin/settings',
      '/administrator',
      '/dashboard/',
      '/admin/../profile',
      '/PROFILE',
    ])('rejects non-allowlisted route %s', (url) => {
      expect(getSafeReturnUrl(url)).toBe('/dashboard');
    });
  });

  describe('Query strings and fragments', () => {
    it.each([
      '/profile?tab=settings',
      '/admin/users?page=2',
      '/profile#account',
      '/admin#users',
      '/login?returnUrl=https://example.com',
      '/profile?redirect=//example.com',
    ])('rejects URL with additional parameters %s', (url) => {
      expect(getSafeReturnUrl(url)).toBe('/dashboard');
    });
  });
});