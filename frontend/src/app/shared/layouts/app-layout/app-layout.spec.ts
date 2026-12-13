import { signal } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthFacade } from '../../../core/facades/auth.facade';
import { AppLayout } from './app-layout';

describe('AppLayout', () => {
  let component: AppLayout;
  let fixture: ComponentFixture<AppLayout>;
  let router: Router;
  let originalMatchMedia: PropertyDescriptor | undefined;

  const isBusy = signal(false);
  const isAuthenticated = signal(true);
  const logout = vi.fn();

  beforeEach(async () => {
    isBusy.set(false);
    isAuthenticated.set(true);

    logout.mockReset();
    logout.mockReturnValue(of(undefined));

    originalMatchMedia = Object.getOwnPropertyDescriptor(
      window,
      'matchMedia',
    );


    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn().mockReturnValue(true),
      })),
    });

    await TestBed.configureTestingModule({
      imports: [AppLayout],
      providers: [
        provideRouter([]),
        {
          provide: AuthFacade,
          useValue: {
            isBusy,
            isAuthenticated,
            isAdmin: signal(false),
            user: signal(null),
            roles: signal([]),
            isLoading: signal(false),
            isInitialized: signal(true),
            logout,
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigate')
      .mockResolvedValue(true);

    fixture = TestBed.createComponent(AppLayout);
    component = fixture.componentInstance;

    await fixture.whenStable();

vi.mocked(router.navigate).mockClear();
  });

  afterEach(() => {
    fixture?.destroy();

    if (originalMatchMedia) {
      Object.defineProperty(
        window,
        'matchMedia',
        originalMatchMedia,
      );
    } else {
      Reflect.deleteProperty(window, 'matchMedia');
    }

    vi.restoreAllMocks();
  });

  it('isolates the mobile drawer and restores focus on Escape', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const trigger = host.querySelector<HTMLButtonElement>('[aria-controls="application-sidebar"]')!;
    const panel = host.querySelector<HTMLElement>('#application-sidebar')!;
    const content = host.querySelector<HTMLElement>('.main-container')!;
    expect(panel.hasAttribute('inert')).toBe(true);
    trigger.click();
    await fixture.whenStable();
    expect(content.hasAttribute('inert')).toBe(true);
    expect(panel.getAttribute('aria-modal')).toBe('true');
    expect(panel.contains(document.activeElement)).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(content.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  describe('Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('initializes without an active logout operation', () => {
      expect(component.isLoggingOut()).toBe(false);
      expect(component.sidebarOpen()).toBe(false);
    });
  });

  describe('Successful logout', () => {
    it('calls the authentication facade once', async () => {
      await component.logout();

      expect(logout).toHaveBeenCalledTimes(1);
    });

    it('navigates to login after successful logout', async () => {
      await component.logout();

      expect(router.navigate).toHaveBeenCalledWith(
        ['/login'],
        {
          replaceUrl: true,
          state: {
            logoutFailed: false,
          },
        },
      );
    });

    it('closes the mobile sidebar during logout', async () => {
      component.sidebarOpen.set(true);

      await component.logout();

      expect(component.sidebarOpen()).toBe(false);
    });

    it('clears logout state after completion', async () => {
      await component.logout();

      expect(component.isLoggingOut()).toBe(false);
    });
  });

  describe('Concurrent logout protection', () => {
    it('maintains logout state while the request is pending', async () => {
      const response = new Subject<void>();

      logout.mockReturnValue(response);

      const pendingLogout = component.logout();

      expect(component.isLoggingOut()).toBe(true);

      expect(router.navigate).not.toHaveBeenCalled();

      response.next(undefined);
      response.complete();

      await pendingLogout;

      expect(component.isLoggingOut()).toBe(false);
    });

    it('prevents duplicate logout operations', async () => {
      const response = new Subject<void>();

      logout.mockReturnValue(response);

      const first = component.logout();
      const second = component.logout();

      await second;

      expect(logout).toHaveBeenCalledTimes(1);

      response.next(undefined);
      response.complete();

      await first;

      expect(router.navigate).toHaveBeenCalledTimes(1);
    });

    it('prevents logout while authentication is busy', async () => {
      isBusy.set(true);

      await component.logout();

      expect(logout).not.toHaveBeenCalled();

      expect(router.navigate).not.toHaveBeenCalled();

      expect(component.isLoggingOut()).toBe(false);
    });

    it('maintains logout state until navigation completes', async () => {
      const response = new Subject<void>();

      logout.mockReturnValue(response);

      let finishNavigation!: (value: boolean) => void;

      const navigation = new Promise<boolean>(resolve => {
        finishNavigation = resolve;
      });

      vi.mocked(router.navigate)
        .mockReturnValueOnce(navigation);

      const pendingLogout = component.logout();

      response.next(undefined);
      response.complete();

      await Promise.resolve();

      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(component.isLoggingOut()).toBe(true);

      finishNavigation(true);

      await pendingLogout;

      expect(component.isLoggingOut()).toBe(false);
    });
  });

  describe('Logout failure handling', () => {
    it('navigates to login with a failure warning', async () => {
      logout.mockReturnValue(
        throwError(() => new Error('Logout failed')),
      );

      await component.logout();

      expect(router.navigate).toHaveBeenCalledWith(
        ['/login'],
        {
          replaceUrl: true,
          state: {
            logoutFailed: true,
          },
        },
      );
    });

    it('clears logout state after failure', async () => {
      logout.mockReturnValue(
        throwError(() => new Error('Logout failed')),
      );

      await component.logout();

      expect(component.isLoggingOut()).toBe(false);
    });

    it('closes the sidebar even when logout fails', async () => {
      component.sidebarOpen.set(true);

      logout.mockReturnValue(
        throwError(() => new Error('Logout failed')),
      );

      await component.logout();

      expect(component.sidebarOpen()).toBe(false);
    });

    it('clears logout state when navigation fails', async () => {
      vi.mocked(router.navigate).mockRejectedValueOnce(
        new Error('Navigation failed'),
      );

      await expect(
        component.logout(),
      ).rejects.toThrow('Navigation failed');

      expect(component.isLoggingOut()).toBe(false);
    });

    it('clears logout state when navigation is cancelled', async () => {
      vi.mocked(router.navigate)
        .mockResolvedValueOnce(false);

      await component.logout();

      expect(component.isLoggingOut()).toBe(false);
    });
  });
});