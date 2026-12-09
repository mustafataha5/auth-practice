
import { HttpErrorResponse } from '@angular/common/http';

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { finalize, timeout } from 'rxjs';

import { AdminService } from '../../../core/services/admin.service';
import { AdminUserResponse } from '../../../core/models/admin.model';
import { AuthFacade } from '../../../core/facades/auth.facade';

@Component({
  selector: 'app-admin-user',
  templateUrl: './users.html',
  styleUrl: './users.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsers implements OnInit {
  // Dependencies
  private readonly service = inject(AdminService);
  private readonly auth = inject(AuthFacade);
  private readonly destroyRef = inject(DestroyRef);

  // Authorization
  readonly isAdmin = this.auth.isAdmin;

  // User state
  readonly users = signal<AdminUserResponse[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  // Pagination
  readonly pageSize = 20;
  readonly offset = signal(0);
  readonly hasNext = signal(false);

  readonly page = computed(() =>
    this.offset() / this.pageSize + 1
  );

  // Filters
  readonly search = signal('');
  readonly status = signal('all');

  readonly filteredUsers = computed(() => {
    const query = this.search().trim().toLowerCase();
    const status = this.status();

    return this.users().filter(user =>
      (!query || user.email.toLowerCase().includes(query)) &&
      (
        status === 'all' ||
        (status === 'active' ? user.is_active : !user.is_active)
      )
    );
  });

  ngOnInit(): void {
    this.loadPage(0);
  }

  // Load a page of users
  loadPage(offset = this.offset()): void {
    if (!this.isAdmin() || this.isLoading() || offset < 0) {
      return;
    }

    this.offset.set(offset);
    this.users.set([]);
    this.hasNext.set(false);
    this.error.set(null);
    this.isLoading.set(true);

    this.service.getUsers({
      limit: this.pageSize + 1,
      offset,
    })
    .pipe(
      timeout(15000),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoading.set(false)),
    )
    .subscribe({
      next: users => {
        if (!this.isAdmin()) {
          return;
        }

        this.users.set(users.slice(0, this.pageSize));

        this.hasNext.set(
          users.length > this.pageSize
        );
      },

      error: (error: unknown) => {
        this.error.set(
          error instanceof HttpErrorResponse &&
          error.status === 403
            ? 'You do not have permission to view users.'
            : 'Unable to load users. Please try again.'
        );
      },
    });
  }

  // Previous page
  previous(): void {
    if (this.offset() > 0) {
      this.loadPage(
        this.offset() - this.pageSize
      );
    }
  }

  // Next page
  next(): void {
    if (this.hasNext()) {
      this.loadPage(
        this.offset() + this.pageSize
      );
    }
  }
}
