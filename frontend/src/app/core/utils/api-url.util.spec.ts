
import { getApiRelativePath } from './api-url.util';

describe('getApiRelativePath', () => {
  const baseUrl = 'https://app.example.com/';
  const productionApi = '/api/v1';
  const developmentApi = 'http://localhost:8000/api/v1';

  describe('Production API configuration', () => {
    it('should accept a relative production API URL', () => {
      expect(
        getApiRelativePath(
          '/api/v1/auth/me',
          productionApi,
          baseUrl,
        ),
      ).toBe('/auth/me');
    });

    it('should accept an absolute same-origin API URL', () => {
      expect(
        getApiRelativePath(
          'https://app.example.com/api/v1/auth/me',
          productionApi,
          baseUrl,
        ),
      ).toBe('/auth/me');
    });

    it('should ignore query parameters and fragments', () => {
      expect(
        getApiRelativePath(
          '/api/v1/admin/users?offset=0&limit=20#section',
          productionApi,
          baseUrl,
        ),
      ).toBe('/admin/users');
    });

    it('should normalize trailing slashes', () => {
      expect(
        getApiRelativePath(
          '/api/v1/auth/login/',
          '/api/v1/',
          baseUrl,
        ),
      ).toBe('/auth/login');
    });

    it('should allow encoded query parameter values', () => {
      expect(
        getApiRelativePath(
          '/api/v1/admin/users?email=a%40example.com',
          productionApi,
          baseUrl,
        ),
      ).toBe('/admin/users');
    });
  });

  describe('Development API configuration', () => {
    it('should accept the configured development origin', () => {
      expect(
        getApiRelativePath(
          `${developmentApi}/auth/me`,
          developmentApi,
          baseUrl,
        ),
      ).toBe('/auth/me');
    });

    it('should reject a different development port', () => {
      expect(
        getApiRelativePath(
          'http://localhost:9000/api/v1/auth/me',
          developmentApi,
          baseUrl,
        ),
      ).toBeNull();
    });

    it('should reject a different protocol', () => {
      expect(
        getApiRelativePath(
          'https://localhost:8000/api/v1/auth/me',
          developmentApi,
          baseUrl,
        ),
      ).toBeNull();
    });

    it('should reject a different hostname', () => {
      expect(
        getApiRelativePath(
          'http://127.0.0.1:8000/api/v1/auth/me',
          developmentApi,
          baseUrl,
        ),
      ).toBeNull();
    });
  });

  describe('Origin isolation', () => {
    it.each([
      'https://external.example/api/v1/auth/me',
      '//external.example/api/v1/auth/me',
      'https://app.example.com.external.example/api/v1/auth/me',
      'https://app.example.com@external.example/api/v1/auth/me',
    ])('should reject an untrusted origin: %s', (url) => {
      expect(
        getApiRelativePath(
          url,
          productionApi,
          baseUrl,
        ),
      ).toBeNull();
    });

    it('should reject URLs containing embedded credentials', () => {
      expect(
        getApiRelativePath(
          'https://user:password@app.example.com/api/v1/auth/me',
          productionApi,
          baseUrl,
        ),
      ).toBeNull();
    });
  });

  describe('API pathname isolation', () => {
    it.each([
      '/api/v2/auth/me',
      '/api/v10/auth/me',
      '/api/v1-malicious/auth/me',
      '/assets/config.json',
      '/api/v1',
      '/api/v1/',
    ])('should reject paths outside the API scope: %s', (url) => {
      expect(
        getApiRelativePath(
          url,
          productionApi,
          baseUrl,
        ),
      ).toBeNull();
    });

    it.each([
      '/api/v1/../outside-api',
      '/api/v1/%2e%2e/outside-api',
      '/api/v1/../../outside-api',
      '/api/v1/%2e%2e/%2e%2e/outside-api',
    ])('should reject paths escaping the API scope: %s', (url) => {
      expect(
        getApiRelativePath(
          url,
          productionApi,
          baseUrl,
        ),
      ).toBeNull();
    });

    it.each([
      '/api/v1/auth/%6cogin',
      '/api/v1/auth%2flogin',
      '/api/v1/auth/%252e%252e/login',
      '/api/v1/auth//login',
    ])('should reject ambiguous API paths: %s', (url) => {
      expect(
        getApiRelativePath(
          url,
          productionApi,
          baseUrl,
        ),
      ).toBeNull();
    });
  });

  describe('Invalid URL handling', () => {
    it.each([
      'http://[invalid',
      'javascript:alert(1)',
      'data:text/plain,example',
      'file:///api/v1/auth/me',
    ])('should reject invalid or unsupported URLs: %s', (url) => {
      expect(
        getApiRelativePath(
          url,
          productionApi,
          baseUrl,
        ),
      ).toBeNull();
    });

    it('should reject an invalid API configuration', () => {
      expect(
        getApiRelativePath(
          '/api/v1/auth/me',
          'http://[invalid',
          baseUrl,
        ),
      ).toBeNull();
    });

    it('should reject an unrestricted root API configuration', () => {
      expect(
        getApiRelativePath(
          '/auth/me',
          '/',
          baseUrl,
        ),
      ).toBeNull();
    });
  });
});
