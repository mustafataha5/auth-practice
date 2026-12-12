import { computed, signal } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { vi } from 'vitest';

import { AuthFacade } from '../../../core/facades/auth.facade';
import { UserResponse } from '../../../core/models/user.model';
import { Sidebar } from './sidebar';

describe('Sidebar', () => {
  let component: Sidebar;
  let fixture: ComponentFixture<Sidebar>;

  const isAuthenticated = signal(true);
  const roles = signal<string[]>(['user']);

  const testUser: UserResponse = {
    id: 'user-123',
    email: 'mustafa@example.com',
    is_active: true,
    created_at: '2026-12-12T00:00:00Z',
  };

  const user = signal<UserResponse | null>(testUser);

  const isAdmin = computed(
    () =>
      isAuthenticated() &&
      roles().includes('admin'),
  );

  beforeEach(async () => {
    isAuthenticated.set(true);
    roles.set(['user']);
    user.set(testUser);

    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([]),
        {
          provide: AuthFacade,
          useValue: {
            isAuthenticated,
            roles,
            user,
            isAdmin,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Sidebar);
    component = fixture.componentInstance;

    await fixture.whenStable();
  });

  function visibleRoutes(): string[] {
    return component.navigationGroups()
      .flatMap(group =>
        group.items.map(item => item.route),
      );
  }

  describe('Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('initializes in expanded mode', () => {
      expect(component.collapsed()).toBe(false);
    });
  });

  describe('Authentication state', () => {
    it('hides navigation for unauthenticated users', () => {
      isAuthenticated.set(false);

      expect(component.navigationGroups()).toEqual([]);
    });

    it('hides navigation for unauthenticated administrators', () => {
      roles.set(['admin']);
      isAuthenticated.set(false);

      expect(component.navigationGroups()).toEqual([]);
    });

    it('restores navigation when authentication becomes available', () => {
      isAuthenticated.set(false);

      expect(component.navigationGroups()).toEqual([]);

      isAuthenticated.set(true);

      expect(visibleRoutes()).toContain('/dashboard');
    });
  });

  describe('Regular user navigation', () => {
    it('displays the dashboard link', () => {
      expect(visibleRoutes()).toContain('/dashboard');
    });

    it('displays the profile link', () => {
      expect(visibleRoutes()).toContain('/profile');
    });

    it('hides the administration dashboard link', () => {
      expect(visibleRoutes()).not.toContain('/admin');
    });

    it('hides the administration users link', () => {
      expect(visibleRoutes()).not.toContain('/admin/users');
    });

    it('removes empty administration groups', () => {
      expect(
        component.navigationGroups()
          .map(group => group.title),
      ).not.toContain('Administration');
    });

    it('displays workspace navigation without assigned roles', () => {
      roles.set([]);

      expect(visibleRoutes()).toEqual([
        '/dashboard',
        '/profile',
      ]);
    });

    it('does not grant administration access to unknown roles', () => {
      roles.set(['manager']);

      expect(visibleRoutes()).not.toContain('/admin');
      expect(visibleRoutes()).not.toContain('/admin/users');
    });
  });

  describe('Administrator navigation', () => {
    beforeEach(() => {
      roles.set(['user', 'admin']);
    });

    it('displays the administration dashboard link', () => {
      expect(visibleRoutes()).toContain('/admin');
    });

    it('displays the administration users link', () => {
      expect(visibleRoutes()).toContain('/admin/users');
    });

    it('preserves regular workspace navigation', () => {
      expect(visibleRoutes()).toContain('/dashboard');
      expect(visibleRoutes()).toContain('/profile');
    });

    it('displays the administration navigation group', () => {
      expect(
        component.navigationGroups()
          .map(group => group.title),
      ).toContain('Administration');
    });

    it('supports an administrator without the user role', () => {
      roles.set(['admin']);

      expect(visibleRoutes()).toContain('/admin');
      expect(visibleRoutes()).toContain('/admin/users');
    });
  });

  describe('Dynamic role changes', () => {
    it('displays administration links when admin role is granted', () => {
      expect(visibleRoutes()).not.toContain('/admin');

      roles.set(['user', 'admin']);

      expect(visibleRoutes()).toContain('/admin');
      expect(visibleRoutes()).toContain('/admin/users');
    });

    it('removes administration links when admin role is revoked', () => {
      roles.set(['user', 'admin']);

      expect(visibleRoutes()).toContain('/admin');

      roles.set(['user']);

      expect(visibleRoutes()).not.toContain('/admin');
      expect(visibleRoutes()).not.toContain('/admin/users');
    });

    it('restores administration links when admin role is reassigned', () => {
      roles.set(['admin']);

      expect(visibleRoutes()).toContain('/admin');

      roles.set(['user']);

      expect(visibleRoutes()).not.toContain('/admin');

      roles.set(['user', 'admin']);

      expect(visibleRoutes()).toContain('/admin');
    });

    it('does not duplicate navigation items with duplicate roles', () => {
      roles.set(['user', 'admin', 'admin']);

      const routes = visibleRoutes();

      expect(new Set(routes).size).toBe(routes.length);
    });
  });

  describe('Account information', () => {
    it('displays the User role label', () => {
      expect(component.displayRole()).toBe('User');
    });

    it('displays the Administrator role label', () => {
      roles.set(['admin']);

      expect(component.displayRole()).toBe('Administrator');
    });

    it('updates the role label after role revocation', () => {
      roles.set(['admin']);

      expect(component.displayRole()).toBe('Administrator');

      roles.set(['user']);

      expect(component.displayRole()).toBe('User');
    });

    it('generates uppercase initials from the user email', () => {
      expect(component.initials()).toBe('MU');
    });

    it('updates initials when account information changes', () => {
      user.set({
        ...testUser,
        email: 'alice@example.com',
      });

      expect(component.initials()).toBe('AL');
    });

    it('uses default initials when user information is unavailable', () => {
      user.set(null);

      expect(component.initials()).toBe('U');
    });

    it('uses default initials when email is empty', () => {
      user.set({
        ...testUser,
        email: '',
      });

      expect(component.initials()).toBe('U');
    });
  });

  describe('Sidebar interactions', () => {
    it('emits the close sidebar event', () => {
      const listener = vi.fn();

      component.closeSidebar.subscribe(listener);

      component.onClose();

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('emits the toggle collapse event', () => {
      const listener = vi.fn();

      component.toggleCollapse.subscribe(listener);

      component.onToggleCollapse();

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('accepts the collapsed input', async () => {
      fixture.componentRef.setInput('collapsed', true);

      await fixture.whenStable();

      expect(component.collapsed()).toBe(true);
    });
  });
});