# Security Testing

**Last updated:** December 8, 2026

## Backend test baseline

Run from the backend directory:

```bash
python -m pytest tests/*.py -v
```

Latest reported result: **30 passed in 3.52 seconds.**

| Test suite | Passed | Coverage |
|---|---:|---|
| test_rate_limit.py | 1 | Rate limiting |
| test_rbac.py | 7 | Role enforcement and access denial |
| test_refresh_security.py | 3 | Refresh reuse and concurrency |
| test_registration.py | 7 | Registration and validation |
| test_sessions.py | 12 | Login, logout, JWT, rotation and CSRF |
| **Total** | **30** | |

Individual suite counts should be reconciled with the README
during the next backend test run.

Passing tests establish tested behavior and do not constitute
an independent security audit.

## Frontend build verification

Reported verification on December 7, 2026:

```bash
npx tsc --noEmit -p tsconfig.app.json
ng build
```

| Verification | Result |
|---|---|
| TypeScript compilation | Passed |
| Angular production build | Passed |
| Initial raw bundle size | 256.17 kB |
| Estimated transfer size | 69.64 kB |
| Build duration | 2.738 seconds |

Successful compilation does not establish runtime
correctness or security.

## Frontend acceptance checklist

### Build and configuration

- [x] TypeScript compilation succeeds.
- [x] Angular production build succeeds.
- [ ] HTTP provider configuration verified at runtime.
- [ ] Development and production API URLs verified.

### Authentication

- [ ] Registration succeeds.
- [ ] Invalid registration input rejected.
- [ ] Duplicate registration handled.
- [ ] Valid login succeeds.
- [ ] Invalid credentials handled.
- [ ] Login rate limiting handled.
- [ ] Logout revokes server session.
- [ ] Failed logout handled accurately.

### Token management

- [ ] Access token attached only to intended API endpoints.
- [ ] Refresh cookie managed by the browser.
- [ ] Required CSRF header included.
- [ ] Expired access token triggers coordinated refresh.
- [ ] Eligible requests retried at most once.
- [ ] Concurrent 401 responses handled correctly.
- [ ] Late 401 responses handled correctly.
- [ ] Refresh failures do not cause retry loops.
- [ ] HTTP 403 does not trigger refresh.
- [ ] Tokens are not persisted in browser storage.

### Session lifecycle

- [ ] Valid session restored after page reload.
- [ ] Anonymous startup handled.
- [ ] Expired refresh cookie handled.
- [ ] Revoked session handled.
- [ ] Network interruptions handled.
- [ ] Authentication timeouts handled.
- [ ] Concurrent login and logout handled.
- [ ] Concurrent logout and refresh handled.
- [ ] Stale responses cannot restore older session state.
- [ ] Old account requests cannot replay under another identity.

### Multi-tab behavior

- [ ] Concurrent refresh across tabs coordinated.
- [ ] Logout synchronized across tabs.
- [ ] Account changes handled across tabs.
- [ ] Stale tab authentication state handled correctly.

### Authorization

- [ ] Anonymous users cannot access protected routes.
- [ ] Authenticated users cannot access guest-only routes.
- [ ] Standard users cannot access admin routes.
- [ ] Admin users can access admin resources.
- [ ] Backend role revocation is enforced.
- [ ] Forged client-side roles cannot grant admin access.

### Browser and deployment security

- [ ] Cookie attributes verified in browser developer tools.
- [ ] Trusted origins and CORS verified.
- [ ] Invalid CSRF requests rejected.
- [ ] Sensitive information excluded from logs.
- [ ] Production HTTPS and cookie configuration verified.

## Automated testing

Planned frontend automated tests:

- AuthStore state transitions.
- AuthFacade workflows.
- Authentication lifecycle and race protection.
- Authentication interceptor.
- Refresh interceptor.
- TokenRefreshService.
- Authentication, guest and role guards.

Prioritize security-critical workflows over broad UI
test coverage.

## Continuous integration

GitHub Actions should verify pull requests by running:

- Backend automated tests.
- Frontend TypeScript compilation.
- Frontend automated tests.
- Angular production build.

## Release acceptance

V1.0 requires passing automated tests, successful builds,
verified critical browser authentication workflows and
documented deployment configuration.