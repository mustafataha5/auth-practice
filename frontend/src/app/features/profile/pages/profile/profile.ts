
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';

import { DatePipe } from '@angular/common';

import { AuthFacade } from '../../../../core/facades/auth.facade';

import { Icon } from '../../../../shared/components/icon/icon';

@Component({
  selector: 'app-profile',
  imports: [DatePipe, Icon],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  private readonly authFacade = inject(AuthFacade);

  // Authentication state
  readonly user = this.authFacade.user;
  readonly roles = this.authFacade.roles;
  readonly isAuthenticated = this.authFacade.isAuthenticated;
  readonly isAdmin = this.authFacade.isAdmin;

  // Display initials
  readonly initials = computed(() =>
    this.user()?.email.substring(0, 2).toUpperCase() || 'U'
  );
}
