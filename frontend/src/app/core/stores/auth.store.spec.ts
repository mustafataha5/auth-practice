
import { TestBed } from '@angular/core/testing';

import { AuthStore } from './auth.store';
import { AuthStatus } from '../models/auth-state.model';
import { UserResponse } from '../models/user.model';

const mockUser: UserResponse = {
  id: 'user-001',
  email: 'user@example.com',
  is_active: true,
  created_at: '2026-12-10T00:00:00Z',
};

const mockAccessToken = 'test-access-token';

describe('AuthStore', () => {
  let store: AuthStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(AuthStore);
  });

  describe('Initialization', () => {
    it('should be created', () => {
      expect(store).toBeTruthy();
    });

    it('should initialize without session credentials', () => {
      expect(store.accessToken()).toBeNull();
      expect(store.user()).toBeNull();
      expect(store.roles()).toEqual([]);
    });

    it('should initialize with the initializing status', () => {
      expect(store.status()).toBe('initializing');
    });

    it('should not authenticate an uninitialized user', () => {
      expect(store.isAuthenticated()).toBe(false);
      expect(store.isAdmin()).toBe(false);
    });

    it('should report loading before initialization completes', () => {
      expect(store.isLoading()).toBe(true);
      expect(store.isInitialized()).toBe(false);
    });
  });

  describe('Session management', () => {
    it('should establish an authenticated session', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['user'],
      );

      expect(store.accessToken()).toBe(mockAccessToken);
      expect(store.user()).toEqual(mockUser);
      expect(store.roles()).toEqual(['user']);
      expect(store.status()).toBe('authenticated');
      expect(store.isAuthenticated()).toBe(true);
      expect(store.isInitialized()).toBe(true);
      expect(store.isLoading()).toBe(false);
    });

    it('should normalize role names when establishing a session', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['USER', 'Admin'],
      );

      expect(store.roles()).toEqual(['user', 'admin']);
    });

    it('should replace an existing session', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['admin'],
      );

      const nextUser: UserResponse = {
        ...mockUser,
        id: 'user-002',
        email: 'another@example.com',
      };

      store.setSession(
        'another-access-token',
        nextUser,
        ['user'],
      );

      expect(store.accessToken()).toBe('another-access-token');
      expect(store.user()).toEqual(nextUser);
      expect(store.roles()).toEqual(['user']);
      expect(store.isAdmin()).toBe(false);
    });

    it('should clear all session credentials and roles', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['admin'],
      );

      store.clearSession();

      expect(store.accessToken()).toBeNull();
      expect(store.user()).toBeNull();
      expect(store.roles()).toEqual([]);
      expect(store.status()).toBe('anonymous');
      expect(store.isAuthenticated()).toBe(false);
      expect(store.isAdmin()).toBe(false);
      expect(store.hasRole('admin')).toBe(false);
      expect(store.isLoading()).toBe(false);
      expect(store.isInitialized()).toBe(true);
    });

    it('should safely clear an already anonymous session', () => {
      store.clearSession();
      store.clearSession();

      expect(store.status()).toBe('anonymous');
      expect(store.accessToken()).toBeNull();
      expect(store.user()).toBeNull();
      expect(store.roles()).toEqual([]);
    });
  });

  describe('Access token updates', () => {
    it('should update the token without changing the user or roles', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['user'],
      );

      store.setAccessToken('refreshed-access-token');

      expect(store.accessToken()).toBe(
        'refreshed-access-token',
      );

      expect(store.user()).toEqual(mockUser);
      expect(store.roles()).toEqual(['user']);
      expect(store.status()).toBe('authenticated');
      expect(store.isAuthenticated()).toBe(true);
    });

    it('should not authenticate a user using only an access token', () => {
      store.setAccessToken(mockAccessToken);

      expect(store.isAuthenticated()).toBe(false);
      expect(store.isAdmin()).toBe(false);
    });

    it('should not authenticate a session without a user', () => {
      store.setAccessToken(mockAccessToken);
      store.setStatus('authenticated');

      expect(store.user()).toBeNull();
      expect(store.isAuthenticated()).toBe(false);
    });
  });

  describe('Role-based state', () => {
    it('should identify an authenticated administrator', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['ADMIN'],
      );

      expect(store.isAdmin()).toBe(true);
      expect(store.hasRole('admin')).toBe(true);
    });

    it('should not identify a regular user as an administrator', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['user'],
      );

      expect(store.isAdmin()).toBe(false);
      expect(store.hasRole('admin')).toBe(false);
      expect(store.hasRole('user')).toBe(true);
    });

    it('should reject role checks when no session exists', () => {
      expect(store.hasRole('admin')).toBe(false);
      expect(store.hasRole('user')).toBe(false);
    });

    it('should not grant administrator state to an anonymous user', () => {
      store.clearSession();
      store.setRoles(['admin']);

      expect(store.isAuthenticated()).toBe(false);
      expect(store.isAdmin()).toBe(false);
      expect(store.hasRole('admin')).toBe(false);
    });

    it('should normalize roles when updating them', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['user'],
      );

      store.setRoles(['USER', 'ADMIN']);

      expect(store.roles()).toEqual(['user', 'admin']);
      expect(store.isAdmin()).toBe(true);
    });

    it('should remove administrator state when the role is removed', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['admin'],
      );

      store.setRoles(['user']);

      expect(store.isAdmin()).toBe(false);
      expect(store.hasRole('admin')).toBe(false);
      expect(store.hasRole('user')).toBe(true);
    });

    it('should revoke all role checks when roles are emptied', () => {
      store.setSession(
        mockAccessToken,
        mockUser,
        ['admin', 'user'],
      );

      store.setRoles([]);

      expect(store.isAdmin()).toBe(false);
      expect(store.hasRole('admin')).toBe(false);
      expect(store.hasRole('user')).toBe(false);
    });
  });

  describe('Authentication status', () => {
    const statusCases: {
      status: AuthStatus;
      loading: boolean;
      initialized: boolean;
    }[] = [
      {
        status: 'initializing',
        loading: true,
        initialized: false,
      },
      {
        status: 'loading',
        loading: true,
        initialized: true,
      },
      {
        status: 'anonymous',
        loading: false,
        initialized: true,
      },
      {
        status: 'authenticated',
        loading: false,
        initialized: true,
      },
      {
        status: 'unauthenticated',
        loading: false,
        initialized: true,
      },
    ];

    it.each(statusCases)(
      'should derive loading and initialization state for $status',
      ({ status, loading, initialized }) => {
        store.setStatus(status);

        expect(store.status()).toBe(status);
        expect(store.isLoading()).toBe(loading);
        expect(store.isInitialized()).toBe(initialized);
      },
    );

    it('should require session credentials for authenticated state', () => {
      store.setStatus('authenticated');

      expect(store.isAuthenticated()).toBe(false);
    });

    it.each([
      'initializing',
      'loading',
      'anonymous',
      'unauthenticated',
    ] as const)(
      'should reject authentication while status is %s',
      (status) => {
        store.setSession(
          mockAccessToken,
          mockUser,
          ['admin'],
        );

        store.setStatus(status);

        expect(store.isAuthenticated()).toBe(false);
        expect(store.isAdmin()).toBe(false);
        expect(store.hasRole('admin')).toBe(false);
      },
    );
  });
});
