import {
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';

import { AuthFacade } from '../../../../core/facades/auth.facade';

import { Icon } from '../../../../shared/components/icon/icon';

@Component({
  selector: 'app-dashboard',
  imports: [Icon],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly authFacade = inject(AuthFacade);

  readonly user = this.authFacade.user;
  readonly roles = this.authFacade.roles;
  readonly isAuthenticated = this.authFacade.isAuthenticated;
  readonly isAdmin = this.authFacade.isAdmin;
}