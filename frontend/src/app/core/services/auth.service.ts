import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  LoginRequest,
  UserRegister,
  TokenResponse,
  LogoutResponse,
} from '../models/auth.model';

import {
  UserResponse,
  UserRolesResponse,
} from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  private readonly csrfHeaders = { 'X-CSRF-Intent': '1' };
  private readonly requestTimeout = 10_000;

  register(data: UserRegister): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/auth/register`,
      data,
      { headers: this.csrfHeaders },
    );
  }

  login(data: LoginRequest): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(
      `${this.apiUrl}/auth/login`,
      data,
      {
        headers: this.csrfHeaders,
        withCredentials: true,
      }
    );
  }

  refresh(): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(
      `${this.apiUrl}/auth/refresh`,
      null,
      {
        withCredentials: true,
        headers: this.csrfHeaders,
        timeout: this.requestTimeout,
      },
    );
  }

  logout(): Observable<LogoutResponse> {
    return this.http.post<LogoutResponse>(
      `${this.apiUrl}/auth/logout`,
      null,
      {
        timeout: this.requestTimeout,
        withCredentials: true,
        headers: this.csrfHeaders,
      }
    );
  }

  me(): Observable<UserResponse> {
    return this.http.get<UserResponse>(
      `${this.apiUrl}/auth/me`,
      {
        timeout: this.requestTimeout,
      },
    );
  }

  getRoles(): Observable<UserRolesResponse> {
    return this.http.get<UserRolesResponse>(
      `${this.apiUrl}/users/me/roles`,
      {
        timeout: this.requestTimeout,
      },
    );
  }
}