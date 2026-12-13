
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';

import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';

import {
  takeUntilDestroyed,
} from '@angular/core/rxjs-interop';

import {
  filter,
  firstValueFrom,
} from 'rxjs';

import { Sidebar } from '../../components/sidebar/sidebar';
import { Header } from '../../components/header/header';

import { AuthFacade } from '../../../core/facades/auth.facade';

const SIDEBAR_STORAGE_KEY =
  'auth-practice.sidebar-collapsed';

@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    Sidebar,
    Header,
  ],
  templateUrl: './app-layout.html',
  styleUrl: './app-layout.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeSidebar()',
    '(window:resize)': 'onResize()',
  },
})
export class AppLayout {
  // Dependencies
  private readonly authFacade = inject(AuthFacade);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // Responsive state
  readonly isDesktop = signal(
    window.matchMedia('(min-width: 1024px)').matches
  );

  readonly sidebarOpen = signal(false);

  readonly sidebarCollapsed = signal(
    this.readSidebarPreference()
  );

  // Collapse applies only on desktop
  readonly effectiveCollapsed = computed(() =>
    this.isDesktop() && this.sidebarCollapsed()
  );

  // Application state
  readonly pageTitle = signal('Dashboard');
  readonly isLoggingOut = signal(false);

  // Authentication state
  readonly isAuthenticated =
    this.authFacade.isAuthenticated;

  readonly isLoading =
    this.authFacade.isLoading;

  constructor() {
    this.updatePageTitle();

    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let wasOpen = false;
    afterRenderEffect(() => {
      const open = this.sidebarOpen();
      if (open === wasOpen) return;
      wasOpen = open;
      const selector = open
        ? '#application-sidebar button[aria-label="Close navigation"]'
        : '[aria-controls="application-sidebar"]';
      if (!this.isDesktop()) host.querySelector<HTMLElement>(selector)?.focus();
    });

    // Update title after successful navigation
    this.router.events
      .pipe(
        filter(
          (event): event is NavigationEnd =>
            event instanceof NavigationEnd
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.updatePageTitle();
        this.closeSidebar();
      });

    // Handle session expiration and cross-tab logout
    effect(() => {
      const ready =
        this.authFacade.isInitialized() &&
        !this.authFacade.isLoading() &&
        !this.authFacade.isBusy();

      if (
        ready &&
        !this.isAuthenticated() &&
        !this.isLoggingOut()
      ) {
        void this.router.navigate(['/login'], {
          queryParams: {
            returnUrl: this.router.url,
          },
          replaceUrl: true,
        });
      }
    });
  }

  // Responsive screen management
  onResize(): void {
    const desktop = window.matchMedia(
      '(min-width: 1024px)'
    ).matches;

    if (desktop !== this.isDesktop()) {
      this.sidebarOpen.set(false);
      this.isDesktop.set(desktop);
    }
  }

  // Mobile sidebar
  toggleSidebar(): void {
    if (!this.isDesktop()) {
      this.sidebarOpen.update(open => !open);
    }
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  keepFocus(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || !this.sidebarOpen()) return;
    const panel = event.currentTarget as HTMLElement;
    const controls = Array.from(
      panel.querySelectorAll<HTMLElement>('button:enabled, a[href]'),
    ).filter(control => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    if (!first || !last) return;
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  // Desktop sidebar
  toggleSidebarCollapse(): void {
    if (!this.isDesktop()) {
      return;
    }

    this.sidebarCollapsed.update(
      collapsed => !collapsed
    );

    this.saveSidebarPreference();
  }

  // Secure logout
  async logout(): Promise<void> {
    if (
      this.isLoggingOut() ||
      this.authFacade.isBusy()
    ) {
      return;
    }

    this.isLoggingOut.set(true);
    this.closeSidebar();

    let logoutFailed = false;

    try {
      await firstValueFrom(
        this.authFacade.logout()
      );
    } catch {
      logoutFailed = true;
    }

    try {
      // Keep logout state active until navigation completes
      await this.router.navigate(['/login'], {
        replaceUrl: true,
        state: {
          logoutFailed,
        },
      });
    } finally {
      this.isLoggingOut.set(false);
    }
  }

  // Resolve current page title safely
  private updatePageTitle(): void {
  let route: ActivatedRouteSnapshot | null | undefined =
    this.router.routerState.snapshot?.root;

  let title = 'Dashboard';

  while (route) {
    const routeTitle = route.data?.['title'];

    if (
      typeof routeTitle === 'string' &&
      routeTitle.trim().length > 0
    ) {
      title = routeTitle;
    }

    route = route.firstChild;
  }

  this.pageTitle.set(title);
}

  // Read non-sensitive UI preference
  private readSidebarPreference(): boolean {
    try {
      return localStorage.getItem(
        SIDEBAR_STORAGE_KEY
      ) === 'true';
    } catch {
      return false;
    }
  }

  // Save non-sensitive UI preference
  private saveSidebarPreference(): void {
    try {
      localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        String(this.sidebarCollapsed())
      );
    } catch {
      // Sidebar remains functional if storage is unavailable.
    }
  }
}
