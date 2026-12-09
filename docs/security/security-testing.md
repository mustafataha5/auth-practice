
# Security Testing and Release Verification

**Last updated:** December 9, 2026

**Target release:** v1.0.0

**Status:** Backend and frontend feature implementation
is completed through PR #9.

The previous backend test baseline reported 30 passing
tests. Final automated regression testing, full-stack
integration testing and production security verification
remain pending.

## 1. Testing Objectives

Security testing verifies that Auth Practice provides
correct and consistent authentication, authorization
and session-management behavior.

The testing strategy prioritizes:

- Authentication correctness.
- Server-side authorization enforcement.
- Secure credential handling.
- Session lifecycle integrity.
- Refresh token rotation and reuse detection.
- Concurrent authentication operations.
- Cross-tab session synchronization.
- Restricted automatic request retries.
- Sensitive information protection.
- Deployment configuration security.

The project uses OWASP recommendations and ASVS as
security design and verification references.

Passing automated tests does not constitute formal
OWASP compliance or an independent security audit.

## 2. Testing Strategy

| Testing level | Technology or approach | Purpose |
|---|---|---|
| Backend automated testing | Pytest, FastAPI TestClient, HTTPX | API correctness and security controls |
| Database integration testing | PostgreSQL | Constraints, transactions and session integrity |
| Frontend automated testing | Angular TestBed, Vitest | Authentication state and component behavior |
| Type checking | TypeScript | Compile-time correctness |
| Frontend build | Angular CLI | Production build verification |
| Browser integration testing | Browser and developer tools | End-to-end authentication workflows |
| Security acceptance testing | API and browser verification | Security boundary enforcement |
| Deployment testing | Docker Compose | Production configuration and infrastructure |
| Continuous integration | GitHub Actions, planned | Automated regression prevention |

Security-critical workflows take priority over
exhaustive visual component test coverage.

## 3. Backend Test Baseline

### Previously Reported Results

Latest reported backend result:

**30 passed in 3.52 seconds.**

The following test counts match the test functions
currently present in the repository.

| Test suite | Test count | Coverage |
|---|---:|---|
| test_registration.py | 7 | Registration, validation and default roles |
| test_sessions.py | 12 | Login, JWT, refresh, logout and CSRF |
| test_rbac.py | 7 | Role enforcement and privilege escalation |
| test_refresh_security.py | 3 | Refresh reuse detection and concurrent rotation |
| test_rate_limit.py | 1 | Rate-limit enforcement |
| Total | 30 | |

These are existing test counts and previously
reported results.

A new regression run against the final release
baseline remains required.

### Backend Test Files

```text
backend/tests/
├── conftest.py
├── test_registration.py
├── test_sessions.py
├── test_rbac.py
├── test_refresh_security.py
└── test_rate_limit.py
```

## 4. Backend Test Environment

The backend test configuration is defined in:

```text
backend/tests/conftest.py
```

### Isolated Test Database

The test suite uses a dedicated PostgreSQL database:

```text
auth_test_db
```

The database URL is derived from application
configuration with the database name replaced
by auth_test_db.

The configuration includes a database-name safety
check.

### Test Database Lifecycle

The test suite:

1. Registers SQLAlchemy models.
2. Creates the database tables using model metadata.
3. Opens isolated test transactions.
4. Initializes USER and ADMIN roles.
5. Executes test operations.
6. Rolls back test transactions.
7. Drops test tables after the test session.
8. Disposes the test database engine.

The concurrency test uses its own database connections
to verify concurrent session operations.

### Important Safety Requirements

The test suite creates and drops database tables.

Never configure auth_test_db as a production database
or as a database containing important application data.

Use dedicated test infrastructure and credentials.

The database-name safety check does not replace
proper environment isolation.

### Dependency Overrides

General backend API tests override:

- The database dependency.
- Login rate limiting.
- Registration rate limiting.

Rate limiting is disabled in general tests so
authentication scenarios can run independently.

Dedicated rate-limit tests verify rate-limit behavior.

This means the general authentication tests do not
independently verify real Redis enforcement.

### Migration Testing Limitation

The test database schema is created using SQLAlchemy
metadata rather than running the complete Alembic
migration history.

Migration correctness therefore requires a separate
verification step.

## 5. Existing Registration Tests

File:

```text
backend/tests/test_registration.py
```

| Test | Expected behavior |
|---|---|
| test_registration_success | Valid account registration succeeds |
| test_duplicate_email | Duplicate email registration is rejected |
| test_email_normalization | Email is normalized |
| test_invalid_email | Invalid email is rejected |
| test_weak_length_password | Invalid password length is rejected |
| test_default_user_role | New account receives USER |
| test_same_email_different_case | Case variation cannot create a duplicate account |

All seven tests are implemented.

Final execution results remain pending for
the release baseline.

### Additional Registration Acceptance Tests

- [ ] Verify malformed request bodies are rejected.
- [ ] Verify plaintext passwords are never persisted.
- [ ] Verify password hashes are not returned.
- [ ] Verify registration cannot assign ADMIN privileges.
- [ ] Verify transactional user and role creation.
- [ ] Verify concurrent duplicate registration.
- [ ] Verify missing default-role handling.
- [ ] Verify registration rate limiting.
- [ ] Verify registration behavior during Redis failure.

## 6. Existing Session Tests

File:

```text
backend/tests/test_sessions.py
```

| Test | Expected behavior |
|---|---|
| test_login_success | Valid credentials create a session |
| test_login_wrong_password | Incorrect password is rejected |
| test_login_unknown_user | Unknown account is rejected |
| test_protected_me | Authenticated profile access succeeds |
| test_me_without_token | Missing authentication is rejected |
| test_refresh_rotation | Refresh token rotation succeeds |
| test_logout_revokes_session | Logout revokes the session |
| test_refresh_requires_csrf_header | Missing CSRF header is rejected |
| test_invalid_jwt_rejected | Invalid JWT is rejected |
| test_refresh_rejects_untrusted_origin | Untrusted origin is rejected |
| test_refresh_rejects_missing_origin | Missing origin information is rejected |
| test_logout_rejects_cross_site_request | Cross-site logout is rejected |

All twelve tests are implemented.

### Additional Session Acceptance Tests

- [ ] Verify expired JWT rejection.
- [ ] Verify incorrect JWT issuer rejection.
- [ ] Verify incorrect JWT audience rejection.
- [ ] Verify missing required JWT claims are rejected.
- [ ] Verify incorrect JWT token type is rejected.
- [ ] Verify session ownership validation.
- [ ] Verify inactive user authentication rejection.
- [ ] Verify expired database session rejection.
- [ ] Verify revoked session rejection.
- [ ] Verify logout with missing refresh cookie.
- [ ] Verify logout with malformed refresh credentials.
- [ ] Verify incorrect refresh secret cannot revoke an unrelated session.
- [ ] Verify token responses include Cache-Control: no-store.
- [ ] Verify raw refresh secrets are not stored in PostgreSQL.

## 7. Existing Refresh Security Tests

File:

```text
backend/tests/test_refresh_security.py
```

| Test | Expected behavior |
|---|---|
| test_unknown_secret_does_not_revoke_session | Unknown refresh secret does not revoke the legitimate session |
| test_consumed_token_revokes_session | Recognized consumed token triggers session revocation |
| test_concurrent_refresh | Concurrent refresh operations preserve session integrity |

All three tests are implemented.

### Refresh Security Acceptance Tests

- [ ] Verify successful token rotation.
- [ ] Verify the previous token hash enters replay history.
- [ ] Verify the replacement token hash is persisted.
- [ ] Verify rotation and history insertion are atomic.
- [ ] Verify the session ID remains stable during rotation.
- [ ] Verify successful rotation does not extend database expiration.
- [ ] Verify consumed refresh token reuse revokes the affected session.
- [ ] Verify unknown token secrets do not revoke valid sessions.
- [ ] Verify concurrent refresh requests cannot independently rotate the same token.
- [ ] Verify revoked sessions reject subsequent protected API requests.
- [ ] Verify revoked sessions reject further refresh operations.

These scenarios require final regression execution.

## 8. Existing RBAC Tests

File:

```text
backend/tests/test_rbac.py
```

| Test | Expected behavior |
|---|---|
| test_anonymous_admin_access_denied | Anonymous admin access is denied |
| test_normal_user_cannot_access_admin | Standard user cannot access admin resources |
| test_normal_user_can_get_roles | User can retrieve their assigned roles |
| test_admin_can_list_users | Administrator can list users |
| test_admin_can_get_stats | Administrator can retrieve statistics |
| test_role_revocation_takes_effect | Removed role no longer permits admin access |
| test_forged_admin_role_in_request_denied | Client-supplied role manipulation does not grant admin access |

All seven tests are implemented.

Role removal and forged-role rejection are already
represented in the backend test suite.

### Final Authorization Acceptance Tests

- [ ] Anonymous requests to protected endpoints return 401.
- [ ] Standard users cannot access admin users.
- [ ] Standard users cannot access admin statistics.
- [ ] Administrators can access authorized resources.
- [ ] Valid JWTs cannot bypass removed database roles.
- [ ] Forged client-side roles cannot grant authorization.
- [ ] Inactive administrator accounts are rejected.
- [ ] Revoked administrator sessions are rejected.
- [ ] Expired administrator sessions are rejected.
- [ ] Admin response schemas exclude sensitive authentication data.
- [ ] Pagination parameters cannot bypass authorization.

See [Authorization](authorization.md) for the complete
access-control architecture.

## 9. Existing Rate-Limit Tests

File:

```text
backend/tests/test_rate_limit.py
```

Implemented test:

```text
test_rate_limit_exceeded
```

The existing test verifies rate-limit enforcement.

### Implemented Rate-Limit Configuration

| Endpoint | Request limit | Window |
|---|---|---|
| Login | 10 requests per IP | 60 seconds |
| Registration | 5 requests per IP | 3600 seconds |

### Additional Rate-Limit Verification

- [ ] Verify login endpoint rate limiting.
- [ ] Verify registration endpoint rate limiting.
- [ ] Verify HTTP 429 responses.
- [ ] Verify Retry-After response headers.
- [ ] Verify counter expiration.
- [ ] Verify Redis failure returns HTTP 503.
- [ ] Verify Redis failure does not bypass rate limiting.
- [ ] Verify trusted reverse-proxy configuration.
- [ ] Verify clients cannot bypass limits using forged forwarding headers.

Rate-limit counters are stored in Redis and are
not persistent across Redis restarts.

The current implementation does not provide
account-specific rate limiting or dedicated limits
for refresh and logout endpoints.

These limitations require release security review.

## 10. Frontend Build Verification

### Reported December 7 Baseline

Previously reported verification:

```bash
npx tsc --noEmit -p tsconfig.app.json
ng build
```

| Verification | Reported result |
|---|---|
| TypeScript compilation | Passed |
| Angular production build | Passed |
| Initial raw bundle size | 256.17 kB |
| Estimated transfer size | 69.64 kB |
| Build duration | 2.738 seconds |

Additional successful builds were reported
during development on December 9.

These historical results predate complete
verification of the merged PR #9 baseline.

Successful compilation does not establish
runtime correctness or security.

### Final Build Verification

- [ ] Install dependencies using the lockfile.
- [ ] Run TypeScript compilation.
- [ ] Run Angular automated tests.
- [ ] Run Angular production build.
- [ ] Review build warnings.
- [ ] Record final bundle output.
- [ ] Resolve release-blocking failures.

## 11. Frontend Implementation Checkpoint

Date: December 9, 2026.

Angular features implemented through PR #9 include:

- Authentication core.
- Authentication lifecycle coordination.
- Startup session restoration.
- Cross-tab session coordination.
- Authentication and refresh interceptors.
- Authentication, guest and role guards.
- Safe return URL validation.
- Dynamic error pages.
- Login and registration pages.
- Responsive protected application layout.
- User dashboard.
- Read-only user profile.
- Administrator dashboard.
- Read-only administrator user listing.
- Administrative pagination and page-local filtering.
- Role-aware navigation.
- Backend role-name normalization.

Manual authentication, administrator access and
responsive layout checks have been reported.

Complete automated and browser acceptance testing
against the merged release candidate remains pending.

## 12. Existing Frontend Automated Test Files

The frontend uses Angular testing utilities,
Vitest and jsdom.

The repository contains sixteen specification files.

### Authentication Core Test Files

```text
frontend/src/app/core/
├── services/
│   ├── admin.service.spec.ts
│   ├── auth.service.spec.ts
│   ├── auth-lifecycle.service.spec.ts
│   └── token-refresh.spec.ts
└── stores/
    └── auth.store.spec.ts
```

### Feature Test Files

```text
frontend/src/app/features/
├── auth/
│   └── pages/
│       ├── login/login.spec.ts
│       └── register/register.spec.ts
├── dashboard/
│   └── pages/dashboard/dashboard.spec.ts
├── profile/
│   └── pages/profile/profile.spec.ts
└── admin/
    ├── dashboard/dashboard.spec.ts
    └── users/users.spec.ts
```

### Application and Shared Test Files

```text
frontend/src/app/
├── app.spec.ts
└── shared/
    ├── components/
    │   ├── header/header.spec.ts
    │   ├── icon/icon.spec.ts
    │   └── sidebar/sidebar.spec.ts
    └── layouts/
        └── app-layout/app-layout.spec.ts
```

The presence of specification files does not
establish meaningful test coverage or passing results.

Some component specification files may require
development beyond their initial generated tests.

The final test run must record the actual number
of executed, passed, failed and skipped tests.

## 13. Frontend Automated Testing Priorities

### Priority 1 — Security-Critical Workflows

- [ ] AuthStore authentication state transitions.
- [ ] Role-name normalization.
- [ ] AuthFacade login and logout workflows.
- [ ] Startup session restoration.
- [ ] Authentication lifecycle generation validation.
- [ ] Protection against stale authentication responses.
- [ ] Shared in-flight refresh requests.
- [ ] Refresh failure handling.
- [ ] Authentication interceptor destination restrictions.
- [ ] Refresh interceptor endpoint restrictions.
- [ ] Single-retry enforcement.
- [ ] Authentication guard.
- [ ] Guest guard.
- [ ] Role guard.
- [ ] Authentication readiness handling.
- [ ] Safe return URL validation.

Dedicated specification files are not currently
present for every priority workflow.

Missing security-critical coverage should be added
incrementally.

### Priority 2 — Integration and Feature Behavior

- [ ] Authentication form submission.
- [ ] Authentication error handling.
- [ ] Role-aware navigation.
- [ ] Logout failure presentation.
- [ ] Protected content removal after session loss.
- [ ] Administrator statistics loading.
- [ ] Administrator users pagination.
- [ ] Permission-specific API error handling.

### Priority 3 — Shared UI Regression

- [ ] Header rendering.
- [ ] Sidebar rendering.
- [ ] Responsive layout behavior.
- [ ] Shared icon rendering.
- [ ] Dynamic page titles.
- [ ] Error page presentation.

Broad UI test coverage should not delay critical
authentication and authorization verification.

## 14. Full-Stack Browser Testing Environment

Browser testing should use isolated development
or staging infrastructure.

Prepare:

- Running PostgreSQL instance.
- Running Redis instance.
- FastAPI backend.
- Angular frontend.
- Standard USER test account.
- ADMIN test account.
- Additional test accounts for pagination.
- Browser developer tools.
- At least two tabs for concurrency testing.

Use test credentials only.

Never include real passwords, JWTs or refresh
credentials in screenshots, test reports or logs.

Suggested local endpoints:

```text
Angular: http://localhost:4200
FastAPI: http://localhost:8000
```

Production acceptance testing must also verify
the deployed HTTPS configuration.

## 15. Authentication UI Acceptance Tests

### Registration

- [ ] Valid registration succeeds.
- [ ] Invalid email is rejected.
- [ ] Password length validation works.
- [ ] Password confirmation validation works.
- [ ] Duplicate email receives contextual feedback.
- [ ] Duplicate form submission is prevented.
- [ ] Successful registration presents a success state.
- [ ] Registration success provides navigation to login.
- [ ] Backend errors do not expose sensitive information.

### Login

- [ ] Valid credentials establish authentication.
- [ ] Invalid credentials display contextual errors.
- [ ] Loading state is displayed during submission.
- [ ] Duplicate form submission is prevented.
- [ ] Successful login loads current user details.
- [ ] Successful login loads assigned roles.
- [ ] Authentication failures do not establish a session.
- [ ] Inactive accounts cannot authenticate.
- [ ] Login rate-limit responses are handled correctly.
- [ ] Safe return destinations are respected.

## 16. Session Lifecycle Acceptance Tests

| ID | Scenario | Expected result |
|---|---|---|
| SESSION-01 | Reload with valid refresh cookie | Session is restored |
| SESSION-02 | Reload without refresh cookie | Anonymous state |
| SESSION-03 | Reload with expired session | Authentication denied |
| SESSION-04 | Reload with revoked session | Authentication denied |
| SESSION-05 | Access token expires | Eligible request refreshes and retries once |
| SESSION-06 | Refresh request fails | Local authentication is invalidated |
| SESSION-07 | Backend unavailable during startup | No authenticated access is granted |
| SESSION-08 | Successful logout | Local state cleared and valid server session revoked |
| SESSION-09 | Failed logout | Local state cleared and warning displayed |
| SESSION-10 | Reload after failed logout | Remaining server session behavior is evaluated |
| SESSION-11 | Session expires during protected navigation | Protected access is removed |
| SESSION-12 | User becomes inactive during session | Subsequent protected API requests are rejected |

All scenarios require final browser verification.

## 17. Authentication Concurrency Testing

Concurrent operations require particular attention
because refresh tokens are rotated after use.

### Single-Tab Concurrency

- [ ] Multiple protected requests fail with 401 simultaneously.
- [ ] Concurrent requests share one in-flight refresh.
- [ ] Eligible requests retry using the updated token.
- [ ] Late 401 responses do not cause unnecessary rotation.
- [ ] Failed refresh does not create an infinite retry loop.
- [ ] Logout during refresh cannot restore outdated state.
- [ ] Login during refresh cannot apply stale credentials.
- [ ] Older requests cannot update a newer authentication session.

### Cross-Tab Concurrency

- [ ] Two tabs restore the same browser session.
- [ ] Two tabs attempt refresh simultaneously.
- [ ] Exclusive cross-tab locking coordinates refresh.
- [ ] Logout in one tab clears outdated state in other tabs.
- [ ] Login in one tab invalidates older tab state.
- [ ] Account switching cannot replay requests under another identity.
- [ ] Simultaneous login and logout operations remain consistent.
- [ ] Session revision changes invalidate outdated operations.
- [ ] BroadcastChannel notifications work when supported.
- [ ] Storage events synchronize session revisions.
- [ ] Unsupported Web Locks fail safely.
- [ ] Cross-tab lock acquisition timeout is handled.
- [ ] Network interruption during a locked operation is handled.

### Required Evidence

Record:

- Number of refresh requests.
- Protected request retry behavior.
- Final local authentication state.
- Relevant sanitized HTTP status codes.
- Final backend session revocation state.
- Whether stale responses were discarded.

Do not include raw authentication tokens in
the recorded evidence.

## 18. Route Guard Acceptance Tests

### Route Access Matrix

| Route | Anonymous | USER | ADMIN |
|---|---|---|---|
| /login | Allowed | Redirected | Redirected |
| /register | Allowed | Redirected | Redirected |
| /dashboard | Login redirect | Allowed | Allowed |
| /profile | Login redirect | Allowed | Allowed |
| /admin | Login redirect | Forbidden | Allowed |
| /admin/users | Login redirect | Forbidden | Allowed |
| Public error pages | Allowed | Allowed | Allowed |

### Guard Verification

- [ ] Anonymous users cannot access protected routes.
- [ ] Authenticated users can access their dashboard.
- [ ] Authenticated users can access their profile.
- [ ] Authenticated users are redirected from guest routes.
- [ ] Standard users cannot access admin routes.
- [ ] Administrators can access admin routes.
- [ ] Missing role configuration denies access.
- [ ] Empty role configuration denies access.
- [ ] Invalid role configuration denies access.
- [ ] Guards wait for authentication initialization.
- [ ] Direct URL navigation respects authorization.
- [ ] Denied authenticated admin navigation redirects to /403.
- [ ] Unknown routes display the 404 page.

## 19. Navigation Security

The current return URL validator maintains
an explicit allowlist.

Allowed return destinations:

```text
/dashboard
/profile
/admin
/admin/users
```

Safe fallback:

```text
/dashboard
```

### Acceptance Tests

| Input | Expected result |
|---|---|
| /dashboard | /dashboard |
| /profile | /profile |
| /admin | /admin |
| /admin/users | /admin/users |
| External absolute URL | /dashboard |
| Protocol-relative URL | /dashboard |
| Unknown internal route | /dashboard |
| Missing return URL | /dashboard |

Allowed destinations still require their normal
authentication and authorization guards.

### Additional Navigation Checks

- [ ] External redirects are rejected.
- [ ] Protocol-relative redirects are rejected.
- [ ] Encoded or malformed destinations are rejected.
- [ ] Unknown destinations use the safe fallback.
- [ ] Standard users cannot bypass admin authorization using return URLs.

## 20. Application Layout Acceptance Tests

- [ ] Protected application header is rendered.
- [ ] Workspace navigation is available to authenticated users.
- [ ] Administration navigation is visible only to administrators.
- [ ] All implemented navigation entries are enabled.
- [ ] Desktop sidebar collapse works.
- [ ] Desktop sidebar preference is restored.
- [ ] Mobile sidebar opens correctly.
- [ ] Mobile sidebar closes through backdrop interaction.
- [ ] Mobile sidebar closes through Escape.
- [ ] Mobile sidebar closes after navigation.
- [ ] Current route is highlighted.
- [ ] Page title reflects active navigation.
- [ ] Account dropdown displays current account information.
- [ ] Logout cannot be submitted repeatedly.
- [ ] Logout failure warning is displayed.
- [ ] Protected content disappears after session loss.
- [ ] Layout works across desktop and mobile viewport sizes.

## 21. Dashboard and Profile Acceptance Tests

### User Dashboard

- [ ] Account email is displayed.
- [ ] Session status is displayed.
- [ ] Account activation status is displayed.
- [ ] Account creation date is displayed.
- [ ] Assigned roles are displayed.
- [ ] Profile quick navigation works.
- [ ] Administration quick navigation respects the admin role.
- [ ] Authentication loss removes protected content.

### User Profile

- [ ] User identifier is displayed.
- [ ] Account email is displayed.
- [ ] Account creation date is displayed.
- [ ] Account status is displayed.
- [ ] Assigned roles are displayed.
- [ ] Unauthenticated profile access is denied.
- [ ] A user cannot request another user's profile through an arbitrary identifier.

The current profile feature is read-only.

Profile editing and account management operations
are outside the current v1 scope.

## 22. Administration Acceptance Tests

### Admin Dashboard

- [ ] Administrators can load statistics.
- [ ] Total user count is displayed.
- [ ] Active user count is displayed.
- [ ] Administrator count is displayed.
- [ ] Loading state is displayed.
- [ ] Network failures receive contextual messages.
- [ ] HTTP 403 receives a permission-specific message.
- [ ] Request timeout is handled.
- [ ] Standard users cannot access the statistics endpoint.
- [ ] Stale administrator state cannot authorize backend access.

### Admin User Listing

- [ ] Administrators can load users.
- [ ] User email is displayed.
- [ ] Account status is displayed.
- [ ] Loading state is displayed.
- [ ] Empty results are handled.
- [ ] Previous and next page navigation works.
- [ ] The frontend displays at most 20 users per page.
- [ ] The lookahead record determines next-page availability.
- [ ] Previous-page navigation respects offset zero.
- [ ] Email search is case-insensitive.
- [ ] Active and inactive account filters work.
- [ ] Filtering applies only to the currently loaded page.
- [ ] Request timeout is handled.
- [ ] HTTP 403 receives a permission-specific message.
- [ ] Password and refresh token hashes are not exposed.
- [ ] User mutation controls are not exposed.

### Server-Side Role Removal

- [ ] Remove the ADMIN assignment in the test database.
- [ ] Preserve the currently issued access token.
- [ ] Request an administration endpoint again.
- [ ] Verify that the backend returns HTTP 403.
- [ ] Verify that token refresh is not initiated.
- [ ] Review stale frontend role presentation.

Role removal is already covered by an existing
backend automated test.

The corresponding full-stack browser behavior
still requires verification.

## 23. Dynamic Error Page Acceptance Tests

The application supports thirteen configured
error routes.

| Category | Supported codes |
|---|---|
| Client errors | 400, 401, 403, 404, 405, 408, 409, 422, 429 |
| Server errors | 500, 502, 503, 504 |

### Acceptance Checklist

- [ ] Every configured error route renders correctly.
- [ ] Error-specific titles are displayed.
- [ ] Error-specific descriptions are displayed.
- [ ] Error-specific icons are displayed.
- [ ] Error-specific themes are displayed.
- [ ] Configured navigation actions work.
- [ ] Unknown routes display the 404 page.
- [ ] Error pages remain accessible without authentication.
- [ ] Sensitive backend exception details are not exposed.
- [ ] Feature-level API errors remain contextual.

## 24. HTTP Interceptor and Error Handling Tests

### Authentication Interceptor

- [ ] Access tokens are attached only to eligible API requests.
- [ ] Unrelated external requests receive no authentication token.
- [ ] Authentication endpoints follow their intended header rules.
- [ ] Missing access tokens are handled safely.

### Refresh Interceptor

- [ ] Eligible protected GET requests may trigger refresh.
- [ ] Original eligible requests retry at most once.
- [ ] Mutation requests are not automatically replayed.
- [ ] Public authentication requests do not trigger refresh loops.
- [ ] HTTP 403 does not trigger refresh.
- [ ] HTTP 429 does not trigger unsafe retries.
- [ ] Stale requests cannot retry under a different session.
- [ ] Authentication state is revalidated before retry.
- [ ] Failed refresh terminates the retry workflow.

### Global Error Handling

- [ ] Final HTTP errors propagate to callers.
- [ ] Login errors remain contextual.
- [ ] Registration errors remain contextual.
- [ ] Administrator errors remain contextual.
- [ ] Network failures are handled.
- [ ] Development logs do not expose credentials.
- [ ] Development logs do not expose access tokens.
- [ ] Development logs do not expose refresh credentials.
- [ ] Production debug logging is reviewed.

## 25. CSRF and CORS Verification

### CSRF Acceptance Tests

- [ ] Refresh requires X-CSRF-Intent: 1.
- [ ] Logout requires X-CSRF-Intent: 1.
- [ ] Missing custom header is rejected.
- [ ] Incorrect custom header is rejected.
- [ ] Untrusted Origin is rejected.
- [ ] Missing Origin and Referer are rejected.
- [ ] Trusted Referer fallback is accepted when appropriate.
- [ ] Malformed Referer is rejected.
- [ ] Cross-site Fetch Metadata requests are rejected.
- [ ] Failed CSRF requests do not rotate refresh tokens.
- [ ] Failed CSRF requests do not revoke valid sessions.

The login endpoint does not currently apply
the explicit refresh/logout CSRF dependency.

Login CSRF and session-confusion risks must
be reviewed during the final security assessment.

### CORS Acceptance Tests

- [ ] Trusted frontend origin is accepted.
- [ ] Untrusted frontend origin is rejected.
- [ ] Credentialed requests work as configured.
- [ ] Required headers are permitted.
- [ ] Unexpected headers are restricted.
- [ ] Production origins are configured explicitly.
- [ ] Wildcard origins are not used with credentialed authentication.
- [ ] Production reverse-proxy behavior is verified.

CORS configuration does not replace backend
authentication, authorization or CSRF protection.

## 26. Cookie and Credential Storage Verification

Inspect sanitized browser cookie metadata and
the browser storage interfaces.

### Refresh Cookie

| Attribute | Expected implementation |
|---|---|
| Name | refresh_token |
| HttpOnly | true |
| Secure | true when DEBUG is false |
| SameSite | lax |
| Path | /api/v1/auth |
| Domain | Host-only |
| Max-Age | Configured refresh lifetime in seconds |

### Verification Checklist

- [ ] Refresh cookie is HttpOnly.
- [ ] Production refresh cookie is Secure.
- [ ] SameSite is configured as intended.
- [ ] Cookie path restricts unnecessary requests.
- [ ] Cookie clearing uses matching attributes.
- [ ] Refresh cookie is replaced during rotation.
- [ ] Database session expiration remains authoritative.
- [ ] Access tokens are absent from localStorage.
- [ ] Access tokens are absent from sessionStorage.
- [ ] Refresh secrets are absent from persistent browser storage other than their intended HttpOnly cookie.
- [ ] Cross-tab messages contain no credentials.
- [ ] Session revision identifiers contain no credentials.
- [ ] Sidebar preferences contain no sensitive information.
- [ ] Login and refresh responses prevent token caching.

In-memory access tokens reduce persistent credential
exposure but do not eliminate cross-site scripting risk.

## 27. Database Security Verification

- [ ] Verify Alembic migration history.
- [ ] Verify deployment database revision.
- [ ] Verify model and migration consistency.
- [ ] Verify email uniqueness constraints.
- [ ] Verify role uniqueness constraints.
- [ ] Verify user-role composite primary key.
- [ ] Verify foreign key constraints.
- [ ] Verify session and token history relationships.
- [ ] Verify transactional user registration.
- [ ] Verify atomic token rotation.
- [ ] Verify concurrent session row locking.
- [ ] Verify password hash storage.
- [ ] Verify refresh secret hash storage.
- [ ] Verify database backups are protected.
- [ ] Verify production database permissions.
- [ ] Document session and replay history retention requirements.

Automated cleanup and retention of expired sessions
and consumed-token history are not implemented.

## 28. Production Security Verification

### Environment and Infrastructure

- [ ] DEBUG is disabled.
- [ ] Production HTTPS is configured.
- [ ] JWT signing key is securely generated.
- [ ] JWT signing key is not committed to Git.
- [ ] Database credentials are not committed to Git.
- [ ] Production environment variables are documented.
- [ ] PostgreSQL is not unnecessarily exposed publicly.
- [ ] Redis is not unnecessarily exposed publicly.
- [ ] Production service permissions are reviewed.
- [ ] Reverse-proxy configuration is reviewed.
- [ ] API documentation exposure is reviewed.

### Application Security

- [ ] Backend dependency security review.
- [ ] Frontend dependency security review.
- [ ] Authentication logging review.
- [ ] Sensitive response-data review.
- [ ] Content Security Policy requirements reviewed.
- [ ] Security response headers reviewed.
- [ ] Cookie configuration verified over HTTPS.
- [ ] CORS configuration verified.
- [ ] CSRF configuration verified.
- [ ] Rate-limit configuration verified.
- [ ] Authentication lifecycle verified.
- [ ] Role-based authorization verified.

These items are production verification requirements,
not claims of implemented production hardening.

## 29. Known Security Review Items

| ID | Observation | Required action | Status |
|---|---|---|---|
| SR-01 | Login lacks explicit require_csrf dependency | Review login CSRF and session confusion | Open |
| SR-02 | Failed logout may leave server session valid | Verify failure and reload behavior | Open |
| SR-03 | Cookie lifetime may outlive database session | Verify expiration handling | Open |
| SR-04 | Cross-tab coordination requires Web Locks | Verify browser compatibility and failure behavior | Open |
| SR-05 | Rate limiting uses request peer IP | Review trusted proxy configuration | Open |
| SR-06 | No dedicated refresh/logout rate limits | Evaluate abuse and availability risks | Open |
| SR-07 | Frontend role state may become stale | Verify backend enforcement and data clearance | Open |
| SR-08 | Session history cleanup is not automated | Document retention requirements | Open |
| SR-09 | Production HTTPS and cookie verification pending | Verify deployed configuration | Open |
| SR-10 | Final automated regression results pending | Execute release baseline tests | Open |
| SR-11 | Test schema uses SQLAlchemy metadata | Verify Alembic migrations separately | Open |

These observations are security review items rather
than confirmed exploitable vulnerabilities.

Each item must be evaluated according to impact,
likelihood and release scope.

Release-blocking findings must be resolved before
publishing v1.0.0.

Lower-risk limitations may be documented and deferred
when their residual risk is explicitly accepted.

## 30. Verification Commands

### Backend Infrastructure

From the repository root:

```bash
docker compose up -d
docker compose ps
```

Use isolated test infrastructure and ensure that
auth_test_db exists before running the backend suite.

### Backend Dependencies

From the backend directory with the virtual
environment activated:

```bash
python -m pip install -r requirements.txt
```

### Discover Backend Tests

```bash
python -m pytest --collect-only -q tests/
```

### Execute Backend Regression Tests

```bash
python -m pytest tests/ -v
```

### Execute Individual Security Suites

```bash
python -m pytest tests/test_rbac.py -v

python -m pytest tests/test_refresh_security.py -v

python -m pytest tests/test_sessions.py -v

python -m pytest tests/test_rate_limit.py -v
```

### Database Migration Verification

Use a dedicated, disposable database configured
for migration verification.

```bash
alembic heads
alembic current
alembic upgrade head
alembic check
```

The configured database must be verified before
running migration commands.

### Frontend Dependencies

From the frontend directory:

```bash
npm ci
```

### Frontend Type Checking

```bash
npx tsc --noEmit -p tsconfig.app.json
```

### Frontend Automated Tests

```bash
npm test -- --watch=false
```

### Angular Production Build

```bash
npm run build
```

### Frontend Development Server

```bash
npm start
```

Actual test output must be recorded rather than
assuming that previously passing tests remain valid.

## 31. Test Execution Records

Maintain evidence for each significant verification run.

### Test Run Template

| Field | Value |
|---|---|
| Execution date | Pending |
| Git commit | Pending |
| Git branch | Pending |
| Environment | Pending |
| Backend test results | Pending |
| Frontend test results | Pending |
| TypeScript compilation | Pending |
| Production build | Pending |
| Database migration verification | Pending |
| Browser integration results | Pending |
| Security findings | Pending |
| Release decision | Pending |

### Individual Acceptance Test Record

| Field | Description |
|---|---|
| Test ID | Unique scenario identifier |
| Scenario | Behavior under verification |
| Preconditions | Required accounts and environment |
| Expected result | Intended application behavior |
| Actual result | Observed behavior |
| Status | Pass, Fail, Blocked or Not Run |
| Evidence | Sanitized logs or screenshots |
| Related issue | GitHub issue when applicable |

Previously reported passing tests must remain
distinguishable from the final release verification.

## 32. Continuous Integration

GitHub Actions integration remains planned.

The CI pipeline should verify pull requests through:

- Backend dependency installation.
- Isolated PostgreSQL test configuration.
- Redis test configuration.
- Backend automated tests.
- Frontend dependency installation.
- TypeScript compilation.
- Frontend automated tests.
- Angular production build.
- Docker build validation.

A release candidate must not proceed when required
CI checks fail.

CI must use dedicated test credentials and must
never connect destructive test fixtures to a
production database.

### Suggested CI Workflow

```mermaid
flowchart TD
    PR["Pull Request"] --> Backend["Backend Verification"]
    PR --> Frontend["Frontend Verification"]

    Backend --> Result{"Required Checks Passed?"}
    Frontend --> Result

    Result -->|No| Block["Block Release"]
    Result -->|Yes| Review["Review and Approval"]
```

Automated CI does not replace browser-based
security acceptance testing.

## 33. Release Acceptance Criteria

Before publishing v1.0.0:

### Automated Verification

- [ ] Backend regression tests pass.
- [ ] Frontend automated tests pass.
- [ ] TypeScript compilation passes.
- [ ] Angular production build passes.
- [ ] Database migration verification passes.
- [ ] Critical security test coverage is reviewed.

### Full-Stack Verification

- [ ] Registration and login work.
- [ ] Session restoration works.
- [ ] Automatic token refresh works.
- [ ] Logout and session revocation work.
- [ ] Cross-tab session coordination is verified.
- [ ] Account switching is verified.
- [ ] Route authorization is verified.
- [ ] Direct API authorization is verified.
- [ ] Administration features are verified.
- [ ] Responsive application layout is verified.

### Deployment Verification

- [ ] Production Docker configuration is verified.
- [ ] HTTPS configuration is verified.
- [ ] Refresh cookie configuration is verified.
- [ ] CSRF and CORS configuration is verified.
- [ ] Environment credentials are protected.
- [ ] Production database permissions are reviewed.
- [ ] CI/CD release checks pass.

### Security Review

- [ ] Known security findings are reviewed.
- [ ] Release-blocking security findings are resolved.
- [ ] Residual security risks are documented.
- [ ] Security acceptance evidence is recorded.
- [ ] No unsupported compliance claims are made.

### Documentation and Release

- [ ] README.md reflects the implemented release.
- [ ] TODO.md reflects completed verification tasks.
- [ ] Architecture documentation is synchronized.
- [ ] Database documentation is synchronized.
- [ ] Security documentation is synchronized.
- [ ] Release notes are prepared.
- [ ] Required pull requests are reviewed and merged.
- [ ] Release tag v1.0.0 is created.
- [ ] GitHub release v1.0.0 is published.

## 34. Current Verification Status

| Area | Status |
|---|---|
| Backend feature implementation | Completed |
| Backend test functions | 30 implemented |
| Previous backend test result | 30 reported passing |
| Final backend regression testing | Pending |
| Frontend feature implementation | Completed through PR #9 |
| Frontend specification files | 16 present |
| Previous TypeScript compilation | Reported passing |
| Previous Angular production build | Reported passing |
| Final frontend automated tests | Pending |
| Manual authentication checks | Reported successful |
| Final browser integration testing | Pending |
| Final security acceptance testing | Pending |
| Production deployment verification | Pending |
| Continuous integration | Planned |
| V1.0.0 release | Pending |

The project is entering its verification and
deployment preparation phase.

No additional user-facing features are required
unless they address release-blocking correctness
or security findings.

## 35. Security Standards and References

The following references guide security testing
and verification:

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Web Security Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

These are security reference materials.

This project does not claim formal OWASP
certification, ASVS compliance or an independent
security assessment.

## Related Documentation

- [Authentication](authentication.md)
- [Authorization](authorization.md)
- [Backend Architecture](../architecture/backend-architecture.md)
- [Frontend Architecture](../architecture/frontend-architecture.md)
- [Database Design](../database/database-design.md)
- [Project Roadmap](../../TODO.md)
- [Project README](../../README.md)
