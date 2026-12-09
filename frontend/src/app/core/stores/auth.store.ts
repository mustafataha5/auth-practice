import {
  computed,
  Injectable,
  signal,
} from '@angular/core';

import {
  AuthState,
  AuthStatus,
} from '../models/auth-state.model';

import { UserResponse } from '../models/user.model';

const initialState: AuthState = {
  accessToken: null,
  user: null,
  roles: [],
  status: 'initializing',
};

@Injectable({
  providedIn: 'root',
})
export class AuthStore {
  private readonly state = signal<AuthState>(initialState);

  // Selectors
  readonly accessToken = computed(
    () => this.state().accessToken
  );

  readonly user = computed(
    () => this.state().user
  );

  readonly roles = computed(
    () => this.state().roles
  );

  readonly status = computed(
    () => this.state().status
  );

  // Derived state
  readonly isAuthenticated = computed(
    () =>
      this.status() === 'authenticated' &&
      this.accessToken() !== null &&
      this.user() !== null
  );

  readonly isAdmin = computed(
    () =>
      this.isAuthenticated() &&
      this.roles().includes('admin')
  );

  readonly isLoading = computed(
    () =>
      this.status() === 'loading' ||
      this.status() === 'initializing'
  );

  readonly isInitialized = computed(
    () => this.status() !== 'initializing'
  );


  // State updates
  setAccessToken(accessToken: string): void {
    this.state.update(state => ({
      ...state,
      accessToken,
    }));
  }

  setStatus(status: AuthStatus): void {
    this.state.update(state => ({
      ...state,
      status,
    }));
  }

  setSession(
    accessToken: string,
    user: UserResponse,
    roles: string[],
  ): void {
    this.state.set({
      accessToken,
      user,
      roles: roles.map(role => role.toLowerCase()),
      status: 'authenticated',
    });
  }

  setRoles(roles: string[]): void {
    this.state.update(state => ({
      ...state,
      roles: roles.map(role => role.toLowerCase()),
    }));
  }
  clearSession(): void {
    this.state.set({
      accessToken: null,
      user: null,
      roles: [],
      status: 'anonymous',
    });
  }

  hasRole(role: string): boolean {
    return (
      this.isAuthenticated() &&
      this.roles().includes(role)
    );
  }
}