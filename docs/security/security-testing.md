# Security Testing

**Last updated:** December 9, 2026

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

## Frontend Implementation Checkpoint

Date: December 9, 2026.

Login, registration and the authenticated layout are merged. Latest build, automated tests and browser results remain unverified.

The authentication foundation includes session
lifecycle coordination, startup restoration,
interceptors, guards and return URL validation.

Unit test files exist for authentication services,
admin services, AuthStore, lifecycle coordination
and token refresh.

The presence of these files does not establish
that the latest test suite passes.

## Route Guard Acceptance Tests

- [ ] Anonymous users cannot access protected routes.
- [ ] Authenticated users can access protected routes.
- [ ] Authenticated users are redirected from guest routes.
- [ ] Non-admin users cannot access admin routes.
- [ ] Admin users can access admin routes.
- [ ] Missing role configuration denies access.
- [ ] Guards wait for authentication initialization.

## Authentication UI and layout acceptance

- [ ] Login and registration validation, success and contextual errors.
- [ ] Duplicate submission prevention.
- [ ] Desktop sidebar collapse and preference restoration.
- [ ] Mobile sidebar dismissal via backdrop, Escape and navigation.
- [ ] Responsive layout and active page title.
- [ ] Role-based navigation visibility; unfinished routes remain disabled.
- [ ] Logout success, failure warning, session expiry and cross-tab synchronization.
- [ ] Protected content disappears after local authentication loss.

## Navigation Security

- [ ] Valid internal return URLs are accepted.
- [ ] External URLs are rejected.
- [ ] Protocol-relative URLs are rejected.
- [ ] Unknown return URLs use the safe fallback.

## Error Page Acceptance Tests

- [ ] All 13 error routes render correctly.
- [ ] Error-specific icons and colors are displayed.
- [ ] Error-specific titles and descriptions are displayed.
- [ ] Navigation actions work correctly.
- [ ] Unknown routes display the 404 page.
- [ ] Error pages do not expose sensitive server details.

## HTTP Error Handling

- [ ] Final HTTP errors propagate to callers.
- [ ] Public authentication errors remain contextual.
- [ ] 403 responses do not trigger refresh.
- [ ] Rate-limit errors do not trigger unsafe retries.
- [ ] Development logs contain no credentials or tokens.

## Verification Commands

Backend:

    python -m pytest tests/ -v

Frontend:

    npx tsc --noEmit -p tsconfig.app.json
    ng test --watch=false
    ng build

Full browser integration remains a release requirement.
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