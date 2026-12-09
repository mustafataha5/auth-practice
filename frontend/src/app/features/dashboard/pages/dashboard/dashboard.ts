
import {
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { AuthFacade } from '../../../../core/facades/auth.facade';

import { Icon } from '../../../../shared/components/icon/icon';

import { NAVIGATION_GROUPS } from '../../../../shared/config/navigation.config';

@Component({
  selector: 'app-dashboard',
  imports: [Icon, DatePipe, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly authFacade = inject(AuthFacade);

  // Authentication state
  readonly user = this.authFacade.user;
  readonly roles = this.authFacade.roles;
  readonly isAuthenticated = this.authFacade.isAuthenticated;
  readonly isAdmin = this.authFacade.isAdmin;

  // Quick navigation
  readonly profileLink = NAVIGATION_GROUPS
    .flatMap(group => group.items)
    .find(item => item.route === '/profile');

  readonly adminLink = NAVIGATION_GROUPS
    .flatMap(group => group.items)
    .find(item => item.route === '/admin');
}
