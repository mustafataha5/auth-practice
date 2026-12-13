import { Observable } from 'rxjs';
import { TestBed } from '@angular/core/testing';

import {
  HttpErrorResponse,
  provideHttpClient,
} from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';

import { AuthStore } from '../stores/auth.store';
import { AuthLifecycleService } from './auth-lifecycle.service';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let http: HttpTestingController;
  let store: AuthStore;
  let lifecycle: AuthLifecycleService;
  let errors: HttpErrorResponse[];

  const api = environment.apiUrl;
  const rolesUrl = api + '/users/me/roles';

  const user = {
    id: 'a',
    email: 'a@example.com',
    is_active: true,
    created_at: '2026-01-01',
  };

  const denied = {
    status: 403,
    statusText: 'Forbidden',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AdminService);
    http = TestBed.inject(HttpTestingController);
    lifecycle = TestBed.inject(AuthLifecycleService);
    store = TestBed.inject(AuthStore);

    store.setSession(
      'token',
      user,
      ['USER', 'ADMIN']
    );

    errors = [];
  });

  afterEach(() => {
    http.verify();
  });

  // Shared request helper
  function start(path = 'stats') {
    const request: Observable<unknown> =
      path === 'stats'
        ? service.getStats()
        : service.getUsers();

    request.subscribe({
      error: (error: HttpErrorResponse) =>
        errors.push(error),
    });

    return http.expectOne(
      req => req.url === api + '/admin/' + path
    );
  }

  // ==========================================
  // 1–2. Permission revocation
  // ==========================================

  for (const path of ['stats', 'users']) {
    it(
      'reconciles roles on denied ' +
        path +
        ' without retrying',
      () => {
        start(path).flush({}, denied);

        // Remove administrative access immediately.
        expect(store.isAdmin()).toBe(false);

        http.expectOne(rolesUrl).flush({
          user_id: user.id,
          roles: ['USER', 'EDITOR'],
        });

        expect(store.roles()).toEqual([
          'user',
          'editor',
        ]);

        expect(store.accessToken()).toBe('token');
        expect(errors[0].status).toBe(403);
      }
    );
  }

  // ==========================================
  // 3. Role synchronization failure
  // ==========================================

  it('keeps the original denial when role lookup fails', () => {
    start().flush({}, denied);

    http.expectOne(rolesUrl).flush(
      {},
      {
        status: 500,
        statusText: 'Unavailable',
      }
    );

    expect(store.roles()).toEqual(['user']);
    expect(errors[0].status).toBe(403);
  });

  // ==========================================
  // 4. Stale permission denial
  // ==========================================

  it('ignores a denial from a previous session', () => {
    const request = start();

    lifecycle.invalidate();

    request.flush({}, denied);

    expect(store.isAdmin()).toBe(true);
  });

  // ==========================================
  // 5. Session generation protection
  // ==========================================

  it('ignores late roles after another login by the same account', () => {
    start().flush({}, denied);

    lifecycle.invalidate();

    store.setSession(
      'replacement',
      user,
      ['USER']
    );

    http.expectOne(rolesUrl).flush({
      user_id: user.id,
      roles: ['ADMIN'],
    });

    expect(store.isAdmin()).toBe(false);
  });

  // ==========================================
  // 6. Account identity protection
  // ==========================================

  it('rejects roles for another user', () => {
    start().flush({}, denied);

    http.expectOne(rolesUrl).flush({
      user_id: 'b',
      roles: ['ADMIN'],
    });

    expect(store.isAdmin()).toBe(false);
  });

  // ==========================================
  // 7. Non-authorization errors
  // ==========================================

  it('does not change permissions on a server error', () => {
    start().flush(
      {},
      {
        status: 500,
        statusText: 'Unavailable',
      }
    );

    expect(store.isAdmin()).toBe(true);
    expect(errors[0].status).toBe(500);
  });

  // ==========================================
  // 8. Concurrent permission denials
  // ==========================================

  it('shares the outcome of one lookup for overlapping denials', () => {
    const first = start();
    const second = start('users');

    first.flush({}, denied);
    second.flush({}, denied);

    http.expectOne(rolesUrl).flush({
      user_id: user.id,
      roles: ['USER', 'ADMIN'],
    });

    expect(store.isAdmin()).toBe(true);

    expect(
      errors.map(error => error.status)
    ).toEqual([403, 403]);
  });
});