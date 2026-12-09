
import { HttpErrorResponse } from '@angular/common/http';

import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { finalize, timeout } from 'rxjs';

import { AdminService } from '../../../core/services/admin.service';
import { AdminStatsResponse } from '../../../core/models/admin.model';
import { AuthFacade } from '../../../core/facades/auth.facade';

import { Icon } from '../../../shared/components/icon/icon';

@Component({
  selector: 'app-admin-dashboard',
  imports: [Icon],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboard implements OnInit {
  // Dependencies
  private readonly adminService = inject(AdminService);
  private readonly auth = inject(AuthFacade);
  private readonly destroyRef = inject(DestroyRef);

  // Authorization state
  readonly isAdmin = this.auth.isAdmin;

  // Dashboard state
  readonly stats = signal<AdminStatsResponse | null>(null);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    if (!this.isAdmin() || this.isLoading()) {
      return;
    }

    this.stats.set(null);
    this.error.set(null);
    this.isLoading.set(true);

    this.adminService.getStats()
      .pipe(
        timeout(15000),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: stats => {
          if (this.isAdmin()) {
            this.stats.set(stats);
          }
        },

        error: (error: unknown) => {
          this.error.set(
            error instanceof HttpErrorResponse &&
            error.status === 403
              ? 'You do not have permission to view these statistics.'
              : 'Unable to load statistics. Please try again.'
          );
        },
      });
  }
}
