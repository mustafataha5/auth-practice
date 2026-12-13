import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  catchError,
  defer,
  Observable,
  of,
  switchMap,
  tap,
  throwError,
} from 'rxjs';

import { AuthStore } from '../stores/auth.store';
import { AuthLifecycleService } from './auth-lifecycle.service';
import { AuthTabService } from './auth-tab';
import { AuthService } from './auth.service';

import { environment } from '../../../environments/environment';

import {
  AdminUserResponse,
  AdminStatsResponse,
  AdminUsersQuery,
} from '../models/admin.model';

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly store = inject(AuthStore);
  private readonly lifecycle = inject(AuthLifecycleService);
  private readonly tabs = inject(AuthTabService);
  private readonly auth = inject(AuthService);

  private readonly apiUrl = `${environment.apiUrl}/admin`;

  getUsers(
    query: AdminUsersQuery = {
      limit: 50,
      offset: 0,
    }
  ): Observable<AdminUserResponse[]> {
    return this.checkPermissions(
      this.http.get<AdminUserResponse[]>(
        `${this.apiUrl}/users`,
        {
          params: {
            limit: query.limit,
            offset: query.offset,
          },
        }
      )
    );
  }

  getStats(): Observable<AdminStatsResponse> {
    return this.checkPermissions(
      this.http.get<AdminStatsResponse>(
        `${this.apiUrl}/stats`
      )
    );
  }

  private checkPermissions<T>(
    request: Observable<T>
  ): Observable<T> {
    return defer(() => {
      const generation = this.lifecycle.generation();
      const userId = this.store.user()?.id;

      const current = () =>
        this.lifecycle.isCurrent(generation) &&
        this.store.isAuthenticated() &&
        this.store.user()?.id === userId;

      return request.pipe(
        catchError((error: unknown) => {
          if (
            !(error instanceof HttpErrorResponse) ||
            error.status !== 403 ||
            !current() ||
            !this.store.isAdmin()
          ) {
            return throwError(() => error);
          }

          // Hide privileged UI immediately,
          // even if the role lookup fails.
          this.store.setRoles(
            this.store.roles().filter(
              role => role !== 'admin'
            )
          );

          return this.auth.getRoles().pipe(
            tap(({ user_id, roles }) => {
              this.tabs.assertCurrentSession();

              if (current() && user_id === userId) {
                this.store.setRoles(roles);
              }
            }),

            // Never replay the denied request
            // or replace its original error.
            catchError(() => of(null)),

            switchMap(() => throwError(() => error)),
          );
        }),
      );
    });
  }
}