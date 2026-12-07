# Angular frontend architecture

**Status:** Foundation through Step 9 (refresh interceptor) developed in the guided implementation. Build and browser integration have not been independently verified.

## Structure

```text
frontend/src/
├── environments/
└── app/
    ├── core/
    │   ├── models/
    │   ├── services/
    │   │   ├── auth.service.ts
    │   │   ├── admin.service.ts
    │   │   └── token-refresh.service.ts
    │   ├── stores/auth.store.ts
    │   ├── interceptors/
    │   │   ├── auth.interceptor.ts
    │   │   └── refresh.interceptor.ts
    │   └── guards/                  (planned)
    ├── features/                    (planned pages)
    ├── shared/
    └── app.config.ts
```

## Responsibilities

| Component | Responsibility |
|---|---|
| Environment | Development API URL http://localhost:8000/api/v1; production /api/v1 |
| AuthService | Typed registration, login, logout, refresh, user and role requests |
| AdminService | Typed user listing and statistics requests |
| AuthStore | Signals for access token, user, roles, status and computed authentication state |
| Auth interceptor | Attach Bearer token to matching API requests, excluding public auth operations |
| Refresh interceptor | Handle eligible protected GET 401 responses; retry at most once |
| TokenRefreshService | Share an in-flight refresh, update token, clear local state on failure |

```mermaid
flowchart TD
    UI[Future pages] --> F[Future AuthFacade]
    F --> S[AuthService]
    F --> Store[AuthStore]
    S --> HTTP[HttpClient]
    HTTP --> I[Auth interceptor]
    I --> R[Refresh interceptor]
    R --> API[FastAPI]
    R --> T[TokenRefreshService]
    T --> S
    T --> Store
```

The interceptor chain is registered in app.config.ts in the order authInterceptor, refreshInterceptor. The access token is stored in memory only. Login, refresh and logout use credentialed HTTP calls; the refresh cookie is browser-managed.

Refresh coordination uses RxJS shareReplay with bufferSize 1 and refCount false. Concurrent 401s share a refresh within an application instance. A late 401 can use a newer token. This mechanism does not coordinate across tabs or protect account-switch races yet.

## Models

- LoginRequest: email, password.
- UserRegister: email, password (8–128 characters).
- TokenResponse: access_token, expires_in, token_type (bearer).
- UserResponse: id, email, is_active, created_at.
- UserRolesResponse: user_id, roles (string array).
- AdminUserResponse: id, email, is_active.
- AdminStatsResponse: total_users, active_users, admin_users.
- LogoutResponse: message.

## Next steps

- [ ] AuthFacade and serialized authentication lifecycle; guard stale responses from older sessions.
- [ ] App startup session restoration and initialization state.
- [ ] Authentication, guest and admin guards.
- [ ] Login, registration, dashboard, profile and admin pages.
- [ ] Cross-tab session coordination, logout failure handling and role-state refresh.
- [ ] Angular tests and browser integration testing.
- [ ] Production build, deployment configuration and release.

See [authentication](../security/authentication.md).
