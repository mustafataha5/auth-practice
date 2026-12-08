
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';

import {
  RouterLink,
  RouterLinkActive,
} from '@angular/router';

import { AuthFacade } from '../../../core/facades/auth.facade';

import {
  NAVIGATION_GROUPS,
} from '../../config/navigation.config';

import { Icon } from '../icon/icon';

@Component({
  selector: 'app-sidebar',
  imports: [
    RouterLink,
    RouterLinkActive,
    Icon,
  ],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
  // Dependencies
  private readonly authFacade = inject(AuthFacade);

  // Inputs
  readonly collapsed = input<boolean>(false);

  // Outputs
  readonly closeSidebar = output<void>();
  readonly toggleCollapse = output<void>();

  // Authentication state
  readonly user = this.authFacade.user;
  readonly roles = this.authFacade.roles;
  readonly isAdmin = this.authFacade.isAdmin;

  readonly isAuthenticated =
    this.authFacade.isAuthenticated;

  // Role-based navigation
  readonly navigationGroups = computed(() => {
    if (!this.isAuthenticated()) {
      return [];
    }

    const roles = this.roles();

    return NAVIGATION_GROUPS
      .map(group => ({
        ...group,

        items: group.items.filter(item =>
          !item.roles?.length ||
          item.roles.some(
            role => roles.includes(role)
          )
        ),
      }))
      .filter(group => group.items.length > 0);
  });

  // Account role
  readonly displayRole = computed(() =>
    this.isAdmin() ? 'Administrator' : 'User'
  );

  // User avatar initials
  readonly initials = computed(() => {
    const email = this.user()?.email;

    return email
      ? email.substring(0, 2).toUpperCase()
      : 'U';
  });

  // Mobile close action
  onClose(): void {
    this.closeSidebar.emit();
  }

  // Desktop collapse action
  onToggleCollapse(): void {
    this.toggleCollapse.emit();
  }
}
