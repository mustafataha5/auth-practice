import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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
  private readonly apiUrl = `${environment.apiUrl}/admin`;

  getUsers(
    query: AdminUsersQuery = {
      limit: 50,
      offset: 0,
    }
  ): Observable<AdminUserResponse[]> {
    return this.http.get<AdminUserResponse[]>(
      `${this.apiUrl}/users`,
      {
        params: {
          limit: query.limit,
          offset: query.offset,
        },
      }
    );
  }

  getStats(): Observable<AdminStatsResponse> {
    return this.http.get<AdminStatsResponse>(
      `${this.apiUrl}/stats`
    );
  }
}