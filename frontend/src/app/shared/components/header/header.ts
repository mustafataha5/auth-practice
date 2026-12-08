
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { AuthFacade } from '../../../core/facades/auth.facade';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-header',
  imports: [Icon],
  templateUrl: './header.html',
  styleUrl: './header.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeMenu()',
    '(document:click)': 'closeMenu()',
  },
})
export class Header {
  private readonly authFacade = inject(AuthFacade);

  // Inputs
  readonly title = input<string>('Dashboard');
  readonly sidebarOpen = input<boolean>(false);

  // Outputs
  readonly toggleSidebar = output<void>();
  readonly logoutRequested = output<void>();

  // Authentication state
  readonly user = this.authFacade.user;
  readonly roles = this.authFacade.roles;
  readonly isAdmin = this.authFacade.isAdmin;
  readonly isBusy = this.authFacade.isBusy;

  // UI state
  readonly menuOpen = signal(false);

  readonly displayRole = computed(() =>
    this.isAdmin() ? 'Administrator' : 'User'
  );

  readonly initials = computed(() => {
    const email = this.user()?.email;

    return email
      ? email.substring(0, 2).toUpperCase()
      : 'U';
  });

  onToggleSidebar(): void {
    this.closeMenu();
    this.toggleSidebar.emit();
  }

  toggleMenu(event: MouseEvent): void {
    event.stopPropagation();

    this.menuOpen.update(open => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  onLogout(): void {
    if (this.isBusy()) {
      return;
    }

    this.closeMenu();
    this.logoutRequested.emit();
  }
}
