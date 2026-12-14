
# Security Testing and Release Verification

**Last updated:** December 14, 2026

**Target release:** v1.0.0

**API version:** 0.1.0

**Status:** Backend and frontend feature implementation
is completed.

Backend authentication corrections were merged through
PR #14.

Frontend automated verification was completed through
PR #15.

PR #23 merged. The 13 new cases in test_auth_boundaries.py cover session expiry, deactivation, JWT claims, malformed cookies, Redis outages and registration limits. PR #24 merged. Empty database upgrades passed on PostgreSQL 16.2 and 17.12 with Redis 6.2.14. Security, deployment and release review remain open.

The new test_security_hardening.py suite covers registration boundaries,
blocked values, validation response redaction, legacy login, hash upgrades,
rejected credentials, refresh throttling and Redis failure. The Angular suite
checks Unicode length and safe feedback. The isolated test services used
PostgreSQL 16.2 and Redis 6.2.14. Repeat against the Compose versions before release.
Browser acceptance, proxy behavior and dependency audits were not rerun.

## 1. Testing Objectives

Security testing verifies that Auth Practice provides
correct and consistent authentication, authorization
and session-management behavior.

The verification strategy prioritizes:

- Credential validation.
- Password protection.
- Authentication session integrity.
- JWT signature and claim validation.
- Refresh token rotation.
- Refresh token replay detection.
- Session expiration and revocation.
- Server-side authorization.
- Least-privilege access control.
- Authentication race protection.
- Cross-tab session coordination.
- CSRF protection.
- Trusted-origin validation.
- Safe navigation.
- Restricted credential exposure.
- Production deployment security.
- Regression prevention.

Security testing uses OWASP recommendations as
design and verification references.

Passing automated tests does not establish formal
OWASP compliance or constitute an independent
security audit.

## 2. Testing Strategy

| Verification layer | Purpose | Status |
|---|---|---|
| Backend automated tests | Verify API, database and security behavior | Completed development baseline |
| Frontend unit tests | Verify services, state, guards and utilities | Completed |
| Frontend component tests | Verify critical authentication UI behavior | Completed planned Step 22 scope |
| TypeScript compilation | Verify application and test type correctness | Passed |
| Production build | Verify Angular production bundle generation | Passed |
| Frontend dependency audit | Identify reported dependency vulnerabilities | Passed at current checkpoint |
| Full-stack integration | Verify real frontend and backend interaction | Reviewed |
| Browser security acceptance | Verify cookies, session behavior and concurrency | Pending |
| Final security review | Review application controls and outstanding risks | Pending |
| Deployment verification | Verify production infrastructure and configuration | Pending |
| Continuous integration | Automate regression and build verification | Planned |
| Release acceptance | Confirm v1.0.0 readiness | Pending |

Automated verification and production acceptance are
separate activities.

Mocked browser APIs and in-process HTTP tests cannot
establish all real browser and deployment behavior.

## 3. Current Verification Baseline

Local development results on December 14, 2026.

| Metric | Result |
|---|---|
| Backend test files | 11 |
| Backend tests passed | 78 |
| Backend tests failed | 0 |
| Backend execution time | 6.92 seconds |
| Backend configuration | DEBUG=false |
| Frontend test files | 24 |
| Frontend tests passed | 543 |
| Frontend tests failed | 0 |
| Frontend execution time | 4.60 seconds |
| Total passing automated tests | 621 |
| Application TypeScript compilation | Passed |
| Test TypeScript compilation | Passed |
| Angular production build | Passed |
| Production build duration | 3.592 seconds |
| npm audit (December 12) | 0 vulnerabilities reported |

The backend and frontend results were reported from
separate development test executions.

A final regression run against the release candidate
remains required before publishing v1.0.0.

### 3.1 Verification History

| Checkpoint | Backend tests | Frontend tests |
|---|---:|---:|
| Previous development baseline | 30 | 298 |
| December 12 verification | 33 | 522 |
| December 13 verification | 50 | 541 |
| December 14 part 2 | 64 | 543 |

Part 2 added 14 backend tests and 2 frontend tests.

## 4. Backend Dependency Verification

### 4.1 Required Runtime Dependencies

Backend authentication and rate limiting use:

```text
PyJWT==2.15.1
redis==7.4.1
```

PyJWT supports signed JWT creation and validation.

The Redis Python client supports authentication
rate-limit enforcement.

### 4.2 Dependency Manifest Finding

The development environment contains both required
packages.

Clean dependency installation and application startup
were successfully verified with these dependencies
declared during Phase A.

However, the reviewed remote requirements.txt at
commit 58062f9 does not contain the two required
dependency declarations.

The repository dependency manifest must therefore
be reconciled with the verified development environment.

Affected file:

```text
backend/requirements.txt
```

Required correction:

```text
PyJWT==2.15.1
redis==7.4.1
```

### 4.3 Outstanding Dependency Checks

- [ ] Confirm both dependencies are present in the
  release-candidate requirements.txt.
- [ ] Verify installation from the declared requirements
  in a clean Python environment.
- [ ] Run pip check.
- [ ] Verify application startup.
- [ ] Review backend dependency vulnerabilities.
- [ ] Run final backend regression tests.

The previous successful clean-installation experiment
provides development evidence.

The current remote dependency manifest still requires
the missing declarations before release verification
can be completed.

## 5. Backend Test Environment

The backend uses:

- Pytest.
- FastAPI TestClient.
- PostgreSQL test infrastructure.
- SQLAlchemy transactions and savepoints.
- Redis for dedicated rate-limit tests.
- FastAPI dependency overrides.

Test configuration is maintained in:

```text
backend/tests/conftest.py
```

### 5.1 Isolated Test Database

The backend tests use a dedicated PostgreSQL database:

```text
auth_test_db
```

The test configuration replaces the configured
application database name with the test database name.

Test execution must use disposable infrastructure.

The test database name check does not independently
establish that the configured database server is safe.

### 5.2 Test Database Lifecycle

The test infrastructure:

1. Initializes the required test tables.
2. Creates isolated database connections.
3. Initializes default role definitions.
4. Configures SQLAlchemy test sessions.
5. Applies application dependency overrides.
6. Executes individual test cases.
7. Rolls back test-specific database changes.
8. Removes test tables during suite cleanup.

### 5.3 Important Safety Requirements

- Never execute tests against production infrastructure.
- Never use a database containing data that must be preserved.
- Use a dedicated test database.
- Use isolated test credentials.
- Use an isolated Redis instance for security testing.
- Keep actual credentials outside tracked files.
- Confirm the target database before executing tests.

The test suite performs database schema creation
and cleanup operations.

### 5.4 Dependency Overrides

General API tests override the application database
dependency.

Rate-limit dependencies are also overridden in
general API tests.

The dedicated rate-limit test exercises the actual
Redis-backed implementation separately.

### 5.5 Migration verification

The API fixtures still use SQLAlchemy metadata in auth_test_db.
test_migrations.py uses a separate empty auth_migration_<uuid> database.
The local test role needs CREATEDB. Alembic upgrades to head, then the test
checks tables, primary keys and Alembic model differences including types
and server defaults. Cleanup drops only the database created by this test.
Existing data upgrades, downgrade behavior and role seeding remain separate.

## 6. Backend HTTPS Test Configuration

Completed during Phase A.2.

The FastAPI TestClient uses an HTTPS base URL:

```python
with TestClient(
    app,
    base_url="https://testserver",
) as test_client:
    yield test_client
```

The refresh cookie is configured with:

```python
secure=not settings.DEBUG
```

Using an HTTPS test base URL allows the test client
to send Secure refresh cookies when DEBUG=false.

Application cookie security settings remain unchanged.

### 6.1 Verification

- [x] HTTPS TestClient configuration.
- [x] Refresh token rotation with DEBUG=false.
- [x] Logout and session revocation with DEBUG=false.
- [x] Complete backend regression testing with DEBUG=false.

### 6.2 Limitations

The HTTPS test base URL simulates HTTPS request
and cookie behavior.

It does not verify:

- TLS certificate configuration.
- Reverse-proxy HTTPS termination.
- Actual browser cookie behavior.
- Production network security.
- Production secure-context requirements.

These checks remain part of deployment verification.

## 7. Backend Test Baseline

### 7.1 Test Files

```text
backend/tests/
├── conftest.py
├── test_login_rejection.py
├── test_migrations.py
├── test_rate_limit.py
├── test_rbac.py
├── test_refresh_security.py
├── test_registration.py
└── test_sessions.py
```

### 7.2 Test Results

| Test file | Passed |
|---|---:|
| test_login_rejection.py | 3 |
| test_rate_limit.py | 1 |
| test_rbac.py | 7 |
| test_refresh_security.py | 3 |
| test_registration.py | 7 |
| test_sessions.py | 12 |
| Total | 33 |

Latest reported result:

```text
33 passed in 4.04s
```

Execution configuration:

```text
DEBUG=false
```

## 8. Registration Test Coverage

Location:

```text
backend/tests/test_registration.py
```

| Test | Result |
|---|---|
| test_registration_success | Passed |
| test_duplicate_email | Passed |
| test_email_normalization | Passed |
| test_invalid_email | Passed |
| test_weak_length_password | Passed |
| test_default_user_role | Passed |
| test_same_email_different_case | Passed |

Total: seven passing tests.

### 8.1 Verified Behavior

- Successful account registration.
- Duplicate email rejection.
- Email normalization.
- Invalid email rejection.
- Minimum password length enforcement.
- Default USER role assignment.
- Case-insensitive duplicate email handling.

### 8.2 Additional Registration Acceptance Tests

- [ ] Verify registration through the real Angular UI.
- [ ] Verify maximum password length handling.
- [ ] Verify registration payload restrictions.
- [ ] Verify password hashes remain absent from responses.
- [ ] Verify registration does not issue authentication credentials.
- [ ] Verify concurrent duplicate registration behavior.
- [ ] Review duplicate-email account enumeration exposure.
- [ ] Verify failed registration does not leave partial account data.
- [ ] Verify registration rate limiting through the actual API.

## 9. Login Rejection and Timing Protection

Completed during Phase A.3.

Merged through PR #14.

Location:

```text
backend/tests/test_login_rejection.py
```

The session service performs one password verification
for every login attempt reaching credential validation.

Unknown accounts use a dummy password hash generated
once per application process.

Inactive accounts and incorrect credentials also
perform password verification.

### 9.1 Regression Cases

| Scenario | Result |
|---|---|
| Unknown account | Passed |
| Inactive account | Passed |
| Incorrect password | Passed |

The three parameterized cases use a wrapping mock
to observe the real password verification function.

### 9.2 Required Assertions

Each rejected-login regression case verifies:

- Exactly one password verification call.
- Correct stored or dummy password hash selection.
- HTTP 401 response.
- Generic invalid-credential response.
- No refresh cookie issued.
- No authentication session created.

The expected public response is:

```json
{
  "detail": "Invalid email or password"
}
```

### 9.3 Timing Verification Limitations

The tests verify the number of password verification
operations.

They intentionally avoid unreliable wall-clock timing
assertions.

Database query duration, hashing parameters, system load
and other processing differences may influence the
overall response duration.

The mitigation reduces potential timing-based account
enumeration.

Identical response timing has not been established.

### 9.4 Remaining Security Review

- [ ] Review password hashing parameters.
- [ ] Review dummy hash configuration.
- [ ] Review rejected-login response consistency.
- [ ] Review account enumeration risks.
- [ ] Review interaction with login rate limiting.
- [ ] Review potential resource exhaustion from
  authentication requests.

## 10. Authentication and Session Tests

Location:

```text
backend/tests/test_sessions.py
```

### 10.1 Existing Test Results

| Test | Result |
|---|---|
| test_login_success | Passed |
| test_login_wrong_password | Passed |
| test_login_unknown_user | Passed |
| test_protected_me | Passed |
| test_me_without_token | Passed |
| test_refresh_rotation | Passed |
| test_logout_revokes_session | Passed |
| test_refresh_requires_csrf_header | Passed |
| test_invalid_jwt_rejected | Passed |
| test_refresh_rejects_untrusted_origin | Passed |
| test_refresh_rejects_missing_origin | Passed |
| test_logout_rejects_cross_site_request | Passed |

Total: twelve passing tests.

### 10.2 Covered Workflows

- Successful authentication.
- Invalid credential rejection.
- Unknown account rejection.
- Access token issuance.
- Protected current-user access.
- Missing authentication credentials.
- Refresh token rotation.
- Session revocation.
- Invalid JWT rejection.
- CSRF intent header enforcement.
- Trusted-origin enforcement.
- Cross-site logout rejection.

### 10.3 Additional Session Security Acceptance

- [ ] Verify expired access token handling.
- [ ] Verify invalid JWT signature rejection.
- [ ] Verify incorrect issuer rejection.
- [ ] Verify incorrect audience rejection.
- [ ] Verify unsupported JWT algorithm rejection.
- [ ] Verify missing required claim rejection.
- [ ] Verify incorrect token type rejection.
- [ ] Verify invalid session identifier handling.
- [ ] Verify session ownership validation.
- [ ] Verify inactive account rejection on protected requests.
- [ ] Verify expired refresh session handling.
- [ ] Verify refresh session expiration remains fixed.
- [ ] Verify malformed refresh token rejection.
- [ ] Verify logout with missing or invalid refresh cookie.
- [ ] Verify independent sessions remain isolated.
- [ ] Review authentication response cache headers.

Existing test coverage should be inspected before
introducing additional regression cases.

## 11. Refresh Token Security Tests

Location:

```text
backend/tests/test_refresh_security.py
```

### 11.1 Existing Test Results

| Test | Result |
|---|---|
| test_unknown_secret_does_not_revoke_session | Passed |
| test_consumed_token_revokes_session | Passed |
| test_concurrent_refresh | Passed |

Total: three passing tests.

### 11.2 Expected Security Behavior

| Refresh scenario | Expected result |
|---|---|
| Current valid refresh secret | Successful rotation |
| Previously consumed valid secret | Session revoked |
| Unknown incorrect secret | Rejected without session revocation |
| Expired session | Rejected |
| Revoked session | Rejected |
| Inactive account | Rejected |

Refresh token rotation and consumed-token history
are maintained transactionally in PostgreSQL.

### 11.3 Remaining Refresh Acceptance Tests

- [ ] Verify real browser refresh cookie rotation.
- [ ] Verify multiple concurrent protected API requests.
- [ ] Verify simultaneous refresh across browser tabs.
- [ ] Verify refresh during logout.
- [ ] Verify refresh during account switching.
- [ ] Verify refresh after session expiration.
- [ ] Verify network interruption during refresh.
- [ ] Verify recovery after backend interruption.
- [ ] Verify no unexpected authentication restoration
  after session invalidation.

## 12. Backend RBAC Tests

Location:

```text
backend/tests/test_rbac.py
```

### 12.1 Existing Test Results

| Test | Result |
|---|---|
| test_anonymous_admin_access_denied | Passed |
| test_normal_user_cannot_access_admin | Passed |
| test_normal_user_can_get_roles | Passed |
| test_admin_can_list_users | Passed |
| test_admin_can_get_stats | Passed |
| test_role_revocation_takes_effect | Passed |
| test_forged_admin_role_in_request_denied | Passed |

Total: seven passing tests.

### 12.2 Protected API Access Matrix

| Caller | Current user | Current roles | Admin users | Admin statistics |
|---|---|---|---|---|
| Anonymous | Denied | Denied | Denied | Denied |
| Authenticated USER | Allowed | Allowed | Denied | Denied |
| Authenticated ADMIN | Allowed | Allowed | Allowed | Allowed |
| Inactive account | Denied | Denied | Denied | Denied |
| Revoked session | Denied | Denied | Denied | Denied |

### 12.3 Remaining Authorization Acceptance

- [ ] Verify every administration endpoint requires ADMIN.
- [ ] Verify direct unauthorized API requests.
- [ ] Verify expired and revoked administration sessions.
- [ ] Verify client-supplied role information is ignored.
- [ ] Verify backend role removal takes effect.
- [ ] Verify frontend behavior with stale role state.
- [ ] Verify administration response field restrictions.
- [ ] Review object-level authorization requirements.
- [ ] Review privilege escalation risks.

## 13. Rate-Limit Tests

Location:

```text
backend/tests/test_rate_limit.py
```

### 13.1 Existing Test Result

| Test | Result |
|---|---|
| test_rate_limit_exceeded | Passed |

Total: one passing test.

### 13.2 Implemented Rate Limits

| Endpoint | Limit | Window | Scope |
|---|---:|---|---|
| Login | 10 requests | 60 seconds | Client IP |
| Registration | 5 requests | 3600 seconds | Client IP |

Requests exceeding configured limits receive
HTTP 429 and a Retry-After header.

Redis operation failures produce HTTP 503.

The implementation does not silently disable
authentication rate limiting.

### 13.3 Remaining Rate-Limit Verification

- [ ] Verify actual login endpoint rate limiting.
- [ ] Verify actual registration endpoint rate limiting.
- [ ] Verify counter expiration.
- [ ] Verify independent client counters.
- [ ] Verify Retry-After behavior.
- [ ] Verify Redis unavailability handling.
- [ ] Verify recovery after Redis interruption.
- [ ] Review Redis counter loss after restart.
- [ ] Review reverse-proxy client identification.
- [ ] Review account-specific throttling requirements.
- [ ] Review refresh endpoint throttling requirements.
- [ ] Verify untrusted forwarded headers cannot bypass
  intended rate-limit behavior.

## 14. Frontend Verification Baseline

Step 22 frontend automated verification was completed
on December 12, 2026.

The changes were merged through PR #15.

### 14.1 Testing Technology

- Angular Testing Utilities.
- Angular TestBed.
- Vitest.
- jsdom.
- RxJS observables and subjects.
- Mocked application dependencies.
- Simulated browser APIs.
- Controlled timers.

### 14.2 Reported Results

```text
Test Files  24 passed (24)
     Tests  522 passed (522)
```

Execution time: 14.49 seconds.

### 14.3 Authentication Core Specification Files

| Test file | Responsibility |
|---|---|
| auth.store.spec.ts | Authentication state and role normalization |
| auth.service.spec.ts | Authentication API communication |
| admin.service.spec.ts | Administration API communication |
| auth.facade.spec.ts | Authentication orchestration |
| auth-lifecycle.service.spec.ts | Lifecycle and generation coordination |
| token-refresh.spec.ts | Refresh coordination |
| auth-tab.spec.ts | Cross-tab session synchronization |
| auth.interceptor.spec.ts | Access token attachment |
| refresh.interceptor.spec.ts | Refresh eligibility and retry behavior |
| api-url.util.spec.ts | API destination restrictions |
| auth-guards.spec.ts | Authentication and authorization guards |
| return-url.spec.ts | Safe internal redirect validation |
| errorInterceptor.spec.ts | HTTP error propagation and logging |

### 14.4 Feature and Shared Specification Files

| Component | Test file |
|---|---|
| Application | app.spec.ts |
| Login | login.spec.ts |
| Registration | register.spec.ts |
| User dashboard | dashboard.spec.ts |
| User profile | profile.spec.ts |
| Administration dashboard | dashboard.spec.ts |
| Administration users | users.spec.ts |
| Header | header.spec.ts |
| Sidebar | sidebar.spec.ts |
| Icon | icon.spec.ts |
| Application layout | app-layout.spec.ts |

The dashboard specification files are located in
their respective feature directories.

## 15. Step 22 Test Expansion

| Verification area | Suite tests | Net new tests |
|---|---:|---:|
| AuthTabService | 13 | 13 |
| Route guards | 17 | 17 |
| Safe return URL | 44 | 44 |
| Global error interceptor | 26 | 26 |
| Login page | 35 | 34 |
| Registration page | 47 | 46 |
| AppLayout logout | 15 | 14 |
| Role-based sidebar | 31 | 30 |
| Total | 228 | 224 |

Four existing component creation tests were replaced
by expanded behavior test suites.

### 15.1 Frontend Test Progress

| Development checkpoint | Passing tests |
|---|---:|
| Initial baseline | 298 |
| Cross-tab session coordination | 311 |
| Route guards | 328 |
| Safe return URL | 372 |
| Global error interceptor | 398 |
| Login behavior | 432 |
| Registration behavior | 478 |
| Logout behavior | 492 |
| Role-based navigation | 522 |

The frontend test baseline increased by 224 tests.

The number of tests does not independently establish
code coverage or security assurance.

## 16. Cross-Tab Session Coordination Verification

Location:

```text
frontend/src/app/core/services/auth-tab.spec.ts
```

Total: thirteen passing tests.

### 16.1 Automated Coverage

- [x] Session revision publication.
- [x] Broadcast notification behavior.
- [x] Duplicate revision notification handling.
- [x] Unrelated storage event handling.
- [x] Relevant storage event synchronization.
- [x] Storage clearing.
- [x] Stale session rejection.
- [x] Exclusive lock acquisition.
- [x] Lock retention until operation completion.
- [x] Session changes during lock acquisition.
- [x] Unavailable Web Locks behavior.
- [x] Thirty-second lock acquisition timeout.
- [x] Operation error propagation.
- [x] Timer cleanup.
- [x] Event listener cleanup.
- [x] Broadcast channel cleanup.

The checklist describes behavior exercised across
the thirteen test cases.

### 16.2 Remaining Browser Verification

The tests simulate browser Web Locks, storage events
and BroadcastChannel behavior.

Actual browser implementation and multi-tab concurrency
must be verified during Step 23.

## 17. Route Guard Verification

Location:

```text
frontend/src/app/core/guards/auth-guards.spec.ts
```

| Category | Tests |
|---|---:|
| Authentication guard | 3 |
| Guest guard | 3 |
| Role guard | 8 |
| Authentication readiness | 3 |
| Total | 17 |

### 17.1 Automated Coverage

- [x] Authenticated route access.
- [x] Unauthenticated route rejection.
- [x] Return URL preservation.
- [x] Guest-route access.
- [x] Authenticated guest-route rejection.
- [x] Required role acceptance.
- [x] Insufficient role rejection.
- [x] Multiple allowed-role handling.
- [x] Missing role configuration rejection.
- [x] Empty role array rejection.
- [x] Malformed role configuration rejection.
- [x] Authentication initialization waiting.
- [x] Authentication loading-state waiting.
- [x] Authentication busy-state waiting.

Route guard verification supplements independent
backend authorization testing.

## 18. Safe Return URL Verification

Location:

```text
frontend/src/app/core/utils/return-url.spec.ts
```

| Category | Tests |
|---|---:|
| Allowed internal routes | 4 |
| Missing and invalid values | 4 |
| External URL protection | 8 |
| Encoded and malformed URLs | 10 |
| Non-allowlisted internal routes | 12 |
| Query strings and fragments | 6 |
| Total | 44 |

### 18.1 Allowed Destinations

- /dashboard
- /profile
- /admin
- /admin/users

Invalid destinations fall back to /dashboard.

Administrative destinations remain subject to
authentication and authorization checks.

### 18.2 Automated Coverage

- [x] External URL rejection.
- [x] Protocol-relative URL rejection.
- [x] Unsupported scheme rejection.
- [x] Encoded URL rejection.
- [x] Malformed URL rejection.
- [x] Non-allowlisted route rejection.
- [x] Query string restrictions.
- [x] Fragment restrictions.
- [x] Default destination handling.

Real browser post-login navigation remains part
of integration verification.

## 19. Global Error Interceptor Verification

Location:

```text
frontend/src/app/core/interceptors/errorInterceptor.spec.ts
```

| Category | Tests |
|---|---:|
| Successful requests | 3 |
| Development error handling | 12 |
| Production error handling | 8 |
| Unexpected errors | 2 |
| Request execution | 1 |
| Total | 26 |

### 19.1 Automated Coverage

- [x] Original request forwarding.
- [x] Successful response forwarding.
- [x] HTTP error propagation.
- [x] Unexpected error propagation.
- [x] Development HTTP error logging.
- [x] Production logging restrictions.
- [x] HTTP request method logging.
- [x] HTTP status logging.
- [x] Sensitive information exclusion.
- [x] No independent request retry.

Explicit development interceptor logging contains:

- HTTP request method.
- HTTP response status.

The explicit log message excludes request URLs,
passwords, request bodies, query parameters,
authorization headers and response error details.

Application-wide and server-side logging require
additional security review.

## 20. Authentication UI Verification

### 20.1 Login Page

Location:

```text
frontend/src/app/features/auth/pages/login/login.spec.ts
```

| Category | Tests |
|---|---:|
| Initialization | 2 |
| Form validation | 5 |
| Password visibility | 1 |
| Submission | 5 |
| Successful authentication | 11 |
| Authentication failure | 9 |
| Logout warning | 1 |
| Lifecycle cleanup | 1 |
| Total | 35 |

Automated coverage includes:

- [x] Empty form initialization.
- [x] Invalid credential form rejection.
- [x] Valid credential submission.
- [x] Password visibility.
- [x] Duplicate submission prevention.
- [x] Authentication loading and busy states.
- [x] Safe post-login navigation.
- [x] Password cleanup.
- [x] HTTP error handling.
- [x] Unexpected error handling.
- [x] Authentication session change handling.
- [x] Logout failure warning dismissal.
- [x] Subscription cleanup.

### 20.2 Registration Page

Location:

```text
frontend/src/app/features/auth/pages/register/register.spec.ts
```

| Category | Tests |
|---|---:|
| Initialization | 2 |
| Form validation | 10 |
| Password feedback | 9 |
| Password visibility | 3 |
| Submission | 6 |
| Successful registration | 6 |
| Registration failure | 10 |
| Lifecycle cleanup | 1 |
| Total | 47 |

Automated coverage includes:

- [x] Form initialization.
- [x] Email validation.
- [x] Password length boundaries.
- [x] Password confirmation validation.
- [x] Password length feedback.
- [x] Independent password visibility.
- [x] Registration payload preparation.
- [x] Duplicate submission prevention.
- [x] Authentication busy-state protection.
- [x] Registration success state.
- [x] Form cleanup.
- [x] Navigation to login.
- [x] Contextual registration error handling.
- [x] Subscription cleanup.

Password length feedback tests establish current
UI behavior.

They do not establish actual password strength.

## 21. Logout and Application Layout Verification

Location:

```text
frontend/src/app/shared/layouts/app-layout/app-layout.spec.ts
```

| Category | Tests |
|---|---:|
| Initialization | 2 |
| Successful logout | 4 |
| Concurrent logout protection | 4 |
| Logout failure handling | 5 |
| Total | 15 |

### 21.1 Automated Coverage

- [x] Successful logout orchestration.
- [x] Navigation to login.
- [x] Mobile sidebar cleanup.
- [x] Pending logout operation state.
- [x] Duplicate logout prevention.
- [x] Authentication busy-state handling.
- [x] Pending navigation state.
- [x] Logout failure notification.
- [x] Navigation error handling.
- [x] Navigation cancellation handling.

Backend regression tests independently verify
server-side session revocation.

Section 28 records the failed logout and reload results.

## 22. Role-Based Navigation Verification

Location:

```text
frontend/src/app/shared/components/sidebar/sidebar.spec.ts
```

| Category | Tests |
|---|---:|
| Initialization | 2 |
| Authentication state | 3 |
| Regular user navigation | 7 |
| Administrator navigation | 5 |
| Dynamic role changes | 4 |
| Account information | 7 |
| Sidebar interactions | 3 |
| Total | 31 |

### 22.1 Automated Coverage

- [x] Unauthenticated navigation restrictions.
- [x] Regular user workspace navigation.
- [x] Administrator navigation.
- [x] Hidden administration links for regular users.
- [x] Dynamic frontend role assignment.
- [x] Dynamic frontend role revocation.
- [x] Unknown role handling.
- [x] Duplicate role handling.
- [x] Account role labels.
- [x] User avatar initials.
- [x] Sidebar interaction events.
- [x] Collapsed input handling.

These tests simulate authentication and role-state
changes.

Actual backend role propagation requires separate
full-stack integration verification.

## 23. Frontend Automated Verification Limitations

The completed Step 22 scope covers critical
authentication and navigation behavior.

Some remaining feature specification files are
basic component creation tests.

Detailed acceptance testing remains pending for:

- User dashboard.
- User profile.
- Administration dashboard.
- Administration users.
- Administration pagination and filtering.
- Dynamic error page rendering.
- Responsive layout behavior.

These items are scheduled for Step 23.

Additional unit tests may be introduced when
integration testing identifies specific defects
or uncovered critical behavior.

## 24. TypeScript and Production Build Verification

### 24.1 TypeScript Results

| Check | Result |
|---|---|
| Application TypeScript compilation | Passed |
| Test TypeScript compilation | Passed |

Commands:

```bash
npx tsc --noEmit -p tsconfig.app.json
npx tsc --noEmit -p tsconfig.spec.json
```

### 24.2 Production Build Results

Reported on December 12, 2026.

Command:

```bash
npm run build -- --configuration production
```

| Bundle | Raw size | Estimated transfer size |
|---|---:|---:|
| Main JavaScript | 303.69 kB | 82.07 kB |
| Styles | 26.43 kB | 4.98 kB |
| Total initial bundle | 330.12 kB | 87.05 kB |

Build generation time: 6.801 seconds.

### 24.3 Lazy-Loaded Feature Bundles

| Feature | Raw size | Estimated transfer size |
|---|---:|---:|
| Application layout | 18.62 kB | 4.77 kB |
| Registration | 13.02 kB | 3.77 kB |
| Login | 10.51 kB | 3.47 kB |
| Administration users | 6.26 kB | 2.12 kB |
| Dashboard chunk 1 | 6.14 kB | 1.78 kB |
| Dashboard chunk 2 | 4.16 kB | 1.46 kB |
| Profile | 3.81 kB | 1.41 kB |
| Dynamic error page | 3.75 kB | 1.32 kB |

Shared supporting chunks are omitted from the table.

Build output:

```text
frontend/dist/frontend/
```

Production build success does not establish actual
deployed browser performance or production
security configuration.

## 25. Frontend Dependency Audit

Command:

```bash
npm audit
```

Latest reported result on December 12, 2026:

```text
found 0 vulnerabilities
```

### 25.1 Audit Limitations

The audit result applies to the installed dependency
state and available vulnerability information at the
time of execution.

It does not establish:

- Absence of all possible dependency vulnerabilities.
- Correct application security configuration.
- Absence of insecure application code.
- Production deployment security.
- Formal OWASP compliance.

Backend and frontend dependencies require a final
review before the v1.0.0 release.

## 26. Step 23 — Full-Stack Integration Environment

541 Angular tests passed in 24 files on December 13. All 33 backend tests passed again on December 13. Browser checks are separate.

December 13 browser checks used Chromium 158, PostgreSQL 17.12 and Redis 6.2.14 with disposable accounts.

### Step 23.8 review on December 13

All 66 numbered integration cases have passing evidence across Step 23.
The final run on 735668e included both test suites, both TypeScript
checks, the Angular build and outstanding browser checks.

- Invalid registration and repeated submissions were handled correctly.
- Unknown and inactive users received the same generic login message.
- Safe return URLs worked and an external destination fell back to the dashboard.
- A prefilled Redis counter triggered HTTP 429 with Retry-After and a visible error.
- The browser rejected expired and revoked sessions. The API clamped page sizes
  to 1 and 100 and treated a negative offset as zero.
- Dropping a successful refresh response left the old cookie in Chromium.
  Retrying returned 401, removed the cookie and revoked the database session.
  Explicit sign-in restored access to the requested profile.

Coverage used localhost and disposable data. Production HTTPS, Redis 7
Compose, broader browser coverage and the security review remain open.

### Integration verification results

- Registration and duplicate email rejection passed.
- Incorrect password handling passed.
- Login and session restoration passed.
- Cross-tab logout passed.
- Automatic access token refresh passed.
- Concurrent protected requests passed.
- Cross-tab refresh locking passed.
- Backend authorization enforcement passed.
- Active-session administrator role revocation passed.

### Automatic refresh verification

With a one-minute access token, a protected request returned
HTTP 401 after 65 seconds. Refresh and retry returned HTTP 200.

### Concurrent refresh verification

Four expired requests across two tabs produced one refresh
per tab. The refresh operations ran sequentially.
All four retries succeeded.

### Authorization verification

Both administration endpoints returned HTTP 401 for guests,
HTTP 403 for regular users and HTTP 200 for administrators.

After ADMIN removal, the same access token received HTTP 403
on both administration endpoints and HTTP 200 on the account
endpoint.

### Administrator permission synchronization correction

The previous implementation retained stale administration
navigation after server-side permission revocation.

AdminService now removes administrative access from the local
store when an eligible administration request returns HTTP 403.

The application retrieves current roles and verifies session
generation and account identity before updating the store.

Both administration pages successfully hid privileged links
and protected content without a browser reload.

Eight AdminService regression tests cover permission failures,
session consistency and overlapping authorization denials.

### Known limitations

- An idle tab can retain stale content until denial or reload.
- Redis 7 Docker Compose integration remains to be verified.
- Production HTTPS verification remains pending.
- SES-09 passed after the pending logout correction. See section 28 for limits.
- Final security verification remains pending.


### 26.1 Development Services

| Service | Address |
|---|---|
| Angular | http://localhost:4200 |
| FastAPI | http://localhost:8000 |
| PostgreSQL | 127.0.0.1:5433 |
| Redis | 127.0.0.1:6379 |

Use appropriately configured development settings.

Local HTTP testing uses DEBUG=true where required
by refresh cookie configuration.

Production cookie acceptance must also be performed
using real HTTPS with DEBUG=false.

### 26.2 Required Test Accounts

Prepare disposable development accounts representing:

- A regular active user.
- An active administrator.
- An inactive user.
- An account whose administrative role can be removed.
- Accounts for testing session switching.

Do not use production accounts or real sensitive
user information.

### 26.3 Required Test Tools

- A supported desktop browser.
- Browser developer tools.
- Network request inspection.
- Cookie inspection.
- Browser storage inspection.
- Multiple browser tabs.
- API testing tools where useful.
- Authorized test database access.

Authentication secrets must be redacted from
screenshots, logs and recorded test evidence.

## 27. Authentication UI Acceptance Tests

### 27.1 Registration

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| REG-01 | Valid registration | Account created successfully | Passed |
| REG-02 | Invalid email | Validation error | Passed |
| REG-03 | Password mismatch | Submission prevented | Passed |
| REG-04 | Invalid password length | Validation error | Passed |
| REG-05 | Duplicate registration | Contextual error | Passed |
| REG-06 | Repeated submission | Duplicate request prevented | Passed |
| REG-07 | Registration success | Success state and login navigation | Passed |
| REG-08 | Backend unavailable | Contextual error and usable form | Passed |

### 27.2 Login

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| AUTH-01 | Valid regular user login | Authenticated workspace | Passed |
| AUTH-02 | Valid administrator login | Administration access available | Passed |
| AUTH-03 | Incorrect password | Generic authentication error | Passed |
| AUTH-04 | Unknown account | Generic authentication error | Passed |
| AUTH-05 | Inactive account | Generic authentication error | Passed |
| AUTH-06 | Duplicate submission | Duplicate request prevented | Passed |
| AUTH-07 | Safe return URL | Approved destination used | Passed |
| AUTH-08 | Unsafe return URL | Dashboard fallback | Passed |
| AUTH-09 | Backend unavailable | Contextual authentication error | Passed |
| AUTH-10 | Rate limit exceeded | Correct error presentation | Passed |

## 28. Session Lifecycle Acceptance Tests

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| SES-01 | Reload with valid session | Session restored | Passed |
| SES-02 | Reload without refresh cookie | Anonymous state | Passed |
| SES-03 | Expired access token | Eligible request refreshes successfully | Passed |
| SES-04 | Expired refresh session | Authentication rejected | Passed |
| SES-05 | Revoked session | Protected requests rejected | Passed |
| SES-06 | Successful logout | Local state cleared and session revoked | Passed |
| SES-07 | Reload after successful logout | Session remains unauthenticated | Passed |
| SES-08 | Failed logout | Warning displayed and local state cleared | Passed |
| SES-09 | Reload after failed logout | Stay signed out until explicit sign-in | Passed |
| SES-10 | Backend interruption | Controlled error handling | Passed |
| SES-11 | Backend recovery | Expected session behavior restored | Passed |
| SES-12 | Account switching | Current identity remains consistent | Passed |

### December 13 outage results

Chromium 158, commit 68715da, DEBUG=false, PostgreSQL 17.12 and Redis
6.2.14. Only FastAPI was stopped and restarted. Registration, login
and statistics displayed connection errors and worked on manual retry.

Before the correction, SES-09 reproduced twice. Stop FastAPI while signed in, sign out, restart
FastAPI and reload /login. The warning appeared and the admin page closed.
The refresh cookie survived. Reload sent a successful refresh, rotated
the cookie and reopened the authenticated dashboard without credentials.
This can expose the prior account on a shared device.

With FastAPI available, sign-out returned 200, removed the cookie and
the previous access token received 401 on /auth/me. Reload stayed signed
out. A separate invalid refresh cookie was rejected with 401 and cleared.
Expiry was simulated with a past database timestamp.

### SES-09 retest after the pending logout correction

With the same setup, stopping FastAPI and signing out cleared both tabs.
Reloading offline and again after restart sent only logout requests,
never refresh. The second reload confirmed logout and cleared the cookie.
Independent runs verified the five-second retry, a simulated online event
and explicit login after confirmation. A later event and timer did not
close the new session. With a simulated rejected revision write and the
API available, sign-out still removed the cookie.

Nine new Angular regression cases passed. Both TypeScript checks and
the production build passed. Browser scenarios are separate from the
538 Angular tests. Simultaneous loss of storage and API connectivity
remains a limitation. See authentication.md section 23.3.

## 29. Authentication Concurrency Acceptance

### 29.1 Single-Tab Concurrency

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| CON-01 | Multiple simultaneous protected requests | Coordinated refresh | Passed |
| CON-02 | Multiple HTTP 401 responses | Shared in-flight refresh where applicable | Passed |
| CON-03 | Late HTTP 401 response | No unnecessary refresh or invalid retry | Passed |
| CON-04 | Login during active refresh | Current lifecycle remains consistent | Passed |
| CON-05 | Logout during active refresh | Stale authentication responses rejected | Passed |
| CON-06 | Account switch during pending request | Old response cannot restore previous identity | Passed |

### 29.2 Cross-Tab Concurrency

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| TAB-01 | Open second tab | Valid session restoration | Passed |
| TAB-02 | Concurrent refresh in multiple tabs | Coordinated refresh without avoidable replay | Passed |
| TAB-03 | Logout in first tab | Other tabs invalidate local session | Passed |
| TAB-04 | Account switch in first tab | Other tabs invalidate outdated identity | Passed |
| TAB-05 | Session changes while waiting for lock | Stale operation rejected | Passed |
| TAB-06 | Web Locks unavailable | Coordinated operation fails safely | Passed |
| TAB-07 | Lock acquisition timeout | Waiting operation aborted | Passed |
| TAB-08 | BroadcastChannel unavailable | Storage-based behavior verified | Passed |
| TAB-09 | Storage access restricted | Failure behavior recorded | Passed |
| TAB-10 | Network interruption while holding lock | Consistent cleanup and recovery | Passed |

### December 13 browser verification

Chromium 158, Angular development build, two disposable administrators,
PostgreSQL 17.12 and Redis 6.2.14. Playwright delayed responses and
called Angular services directly to overlap operations.

- A late 401 reused the refreshed token. Two expired requests required
  one refresh. Both retries returned 200.
- Login and logout waited for an active refresh. The old refresh result
  was rejected. A delayed statistics response was discarded after a switch.
- With BroadcastChannel disabled, storage events cleared the other tab.
  A queued refresh sent no request after another tab started logout.
- Without Web Locks, authentication stopped. A 30-second lock timeout
  issued no refresh. Aborting a refresh before server delivery released
  the lock and a reload restored the session.
- On d69c79e a blocked localStorage read caused a blank page. After the
  fix, even with a valid cookie, the login page loaded without refreshing.
  A sign-in attempt showed storage guidance and sent no credentials.
  A fresh tab with storage access restored the existing session.

See the Step 23.8 results in section 26 for lost-response recovery.

### 29.3 Required Concurrency Evidence

Record:

- Browser and version.
- Number of browser tabs.
- Initial authentication state.
- Triggered requests.
- Request ordering.
- Number of refresh calls.
- Session state after completion.
- Any unexpected HTTP 401 or 403 response.
- Whether session revocation occurred.
- Whether stale responses affected current state.

Do not include raw authentication credentials
in recorded test evidence.

## 30. Frontend Route Acceptance

### 30.1 Route Access Matrix

| Route | Anonymous | Regular user | Administrator |
|---|---|---|---|
| /login | Allowed | Redirect dashboard | Redirect dashboard |
| /register | Allowed | Redirect dashboard | Redirect dashboard |
| /dashboard | Redirect login | Allowed | Allowed |
| /profile | Redirect login | Allowed | Allowed |
| /admin | Redirect login | Redirect 403 | Allowed |
| /admin/users | Redirect login | Redirect 403 | Allowed |
| Supported error routes | Allowed | Allowed | Allowed |
| Unknown routes | 404 | 404 | 404 |

Expected access behavior assumes valid session and
current role state where applicable.

### 30.2 Browser Guard Verification

- [x] Verify direct protected URL navigation.
- [x] Verify anonymous administration route rejection.
- [x] Verify regular-user administration route rejection.
- [x] Verify administrator route access.
- [x] Verify authenticated guest-route rejection.
- [ ] Verify navigation during session initialization.
- [ ] Verify navigation during authentication operations.
- [x] Verify safe return URL behavior.
- [x] Verify browser refresh on protected routes.
- [x] Verify browser back and forward navigation.
- [x] Verify unknown route handling.

## 31. Application Layout and Navigation Acceptance

### 31.1 Navigation Security

- [ ] Verify anonymous users cannot see protected workspace navigation.
- [x] Verify regular users cannot see administration links.
- [x] Verify administrators can see administration links.
- [ ] Verify role labels match current frontend state.
- [x] Verify administration links disappear after role state changes.
- [ ] Verify direct API access remains independently enforced.

### 31.2 Responsive Layout

- [x] Verify desktop sidebar expansion.
- [x] Verify desktop sidebar collapse.
- [x] Verify sidebar preference persistence.
- [x] Verify mobile sidebar opening and closing.
- [x] Verify mobile backdrop dismissal.
- [x] Verify responsive transitions.
- [x] Verify header and account dropdown.
- [x] Verify current page titles.
- [x] Verify active navigation highlighting.
- [x] Verify keyboard accessibility.
- [x] Verify reduced-motion behavior.
- [x] Verify logout from desktop and mobile layouts.

## 32. Dashboard and Profile Acceptance

### 32.1 User Dashboard

- [x] Verify authenticated dashboard rendering.
- [x] Verify correct account email.
- [x] Verify correct account activation state.
- [x] Verify session status.
- [ ] Verify account creation date.
- [x] Verify assigned role display.
- [x] Verify profile quick link.
- [x] Verify administrator quick link restrictions.

### 32.2 User Profile

- [x] Verify authenticated profile access.
- [x] Verify correct current user identity.
- [x] Verify account information.
- [x] Verify assigned roles.
- [ ] Verify account initials.
- [x] Verify read-only account presentation.
- [ ] Verify behavior after session invalidation.

## 33. Administration Acceptance Tests

### 33.1 Administration Dashboard

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| ADM-01 | Administrator accesses dashboard | Statistics displayed | Passed |
| ADM-02 | Regular user accesses dashboard | Access denied | Passed |
| ADM-03 | Statistics request pending | Loading state displayed | Passed |
| ADM-04 | Statistics request fails | Contextual error | Passed |
| ADM-05 | ADMIN role removed | Subsequent API request denied | Passed |
| ADM-06 | Backend unavailable | Controlled error handling | Passed |
| ADM-07 | Statistics accuracy | Values match test database | Passed |

### 33.2 Administration User Listing

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| USR-01 | Administrator opens user listing | User records displayed | Passed |
| USR-02 | First page exceeds 20 records | Next-page control available | Passed |
| USR-03 | Navigate to next page | Correct offset requested | Passed |
| USR-04 | Navigate to previous page | Correct page restored | Passed |
| USR-05 | Final page | Next-page control disabled | Passed |
| USR-06 | Page-local email search | Matching loaded users displayed | Passed |
| USR-07 | Active status filter | Active loaded users displayed | Passed |
| USR-08 | Inactive status filter | Inactive loaded users displayed | Passed |
| USR-09 | Empty result | Empty-state presentation | Passed |
| USR-10 | API permission failure | Contextual authorization error | Passed |
| USR-11 | API timeout | Controlled error handling | Passed |
| USR-12 | Sensitive field review | No password or session secrets exposed | Passed |
| USR-13 | Pagination parameter bounds | Backend clamps permitted numeric values | Passed |

### 33.3 Server-Side Role Removal

1. Authenticate a disposable administrator account.
2. Confirm administration API access.
3. Remove the ADMIN assignment using an authorized
   test database operation.
4. Repeat the protected API request.
5. Verify that the backend returns HTTP 403.
6. Observe how the frontend handles stale role state.
7. Verify role visibility after authentication state
   is refreshed.

- [x] Complete the server-side role removal scenario.
- [x] Record backend and frontend observations.

## 34. Dynamic Error Page Acceptance

Supported error categories:

| Category | Status codes |
|---|---|
| Client errors | 400, 401, 403, 404, 405, 408, 409, 422, 429 |
| Server errors | 500, 502, 503, 504 |

Acceptance requirements:

- [x] Verify all supported error routes.
- [x] Verify error-specific messages.
- [x] Verify error-specific icons.
- [x] Verify navigation actions.
- [x] Verify unknown route fallback.
- [x] Verify contextual API errors do not cause
  inappropriate full-page redirection.
- [x] Verify desktop and mobile presentation.
- [x] Verify keyboard interaction.

### December 13 UI verification

Chromium 158 checked the Users layout at widths of 320, 360, 390, 768,
1024 and 1366 pixels. The 24 accounts produced pages of 20 and 4.
Search, status filters, empty states and recovery after timeout passed.
At 360 pixels, focus entered the drawer, Tab and Shift+Tab wrapped and
Escape returned focus to the trigger. Reduced motion disabled the sidebar
transition. All 13 error routes and the fallback rendered the configured
messages and icons at 360 and 1366 pixels. Primary actions worked with
Tab and Enter. These checks do not cover all browsers or assistive technology.

## 35. HTTP Interceptor Integration Verification

### 35.1 Authentication Interceptor

- [ ] Verify Bearer token attachment to eligible requests.
- [ ] Verify authentication tokens are excluded from
  unrelated external destinations.
- [ ] Verify requests without authentication state.
- [ ] Verify current access token updates.

### 35.2 Refresh Interceptor

- [ ] Verify eligible HTTP 401 refresh behavior.
- [ ] Verify HTTP 403 does not trigger refresh.
- [ ] Verify unsupported requests are excluded.
- [ ] Verify shared in-flight refresh requests.
- [ ] Verify late HTTP 401 handling.
- [ ] Verify eligible requests are retried at most once.
- [ ] Verify refresh failure handling.
- [ ] Verify stale authentication operation protection.

### 35.3 Global Error Handling

- [ ] Verify successful responses remain unchanged.
- [ ] Verify HTTP errors reach feature components.
- [ ] Verify contextual error messages.
- [ ] Verify production interceptor logging is disabled.
- [ ] Verify sensitive information is absent from
  explicit application logs.

## 36. Step 24 — CSRF and CORS Verification

### 36.1 CSRF Requirements

Registration, login, refresh and logout require:

```http
X-CSRF-Intent: 1
```

The backend also validates trusted origins and
cross-site Fetch Metadata information.

### 36.2 CSRF Acceptance Checklist

On December 13, test_auth_csrf.py passed 13 cases for login and registration.
These cover missing or incorrect intent, missing or invalid source, untrusted
Origin despite a trusted Referer, cross-site metadata and trusted Referer fallback.
Browser verification of the updated client remains pending.

- [ ] Verify missing CSRF header rejection.
- [ ] Verify incorrect CSRF header rejection.
- [ ] Verify trusted-origin acceptance.
- [ ] Verify untrusted-origin rejection.
- [ ] Verify missing Origin and Referer rejection.
- [ ] Verify accepted Referer fallback behavior.
- [ ] Verify invalid Referer rejection.
- [ ] Verify cross-site Fetch Metadata rejection.
- [ ] Review login CSRF exposure.
- [ ] Review current CSRF protection scope.

### 36.3 CORS Acceptance Checklist

- [ ] Verify explicitly configured allowed origins.
- [ ] Verify untrusted-origin restrictions.
- [ ] Verify credentialed request configuration.
- [ ] Verify supported HTTP methods.
- [ ] Verify Authorization header support.
- [ ] Verify Content-Type header support.
- [ ] Verify X-CSRF-Intent header support.
- [ ] Verify preflight request behavior.
- [ ] Verify production frontend and API origin configuration.

CORS must operate alongside backend authentication,
authorization and explicit CSRF controls.

## 37. Cookie and Credential Storage Verification

### 37.1 Refresh Cookie Configuration

| Attribute | Expected value |
|---|---|
| Name | refresh_token |
| HttpOnly | true |
| Secure | true when DEBUG=false |
| SameSite | Lax |
| Path | /api/v1/auth |
| Domain | Unspecified |
| Max-Age | Configured refresh lifetime |

### 37.2 Acceptance Checklist

- [ ] Verify HttpOnly in browser developer tools.
- [ ] Verify Secure under real HTTPS.
- [ ] Verify SameSite configuration.
- [ ] Verify cookie Path.
- [ ] Verify cookie expiration attributes.
- [ ] Verify cookie replacement during refresh.
- [ ] Verify cookie removal during logout.
- [ ] Verify cookie behavior after invalid refresh.
- [ ] Verify fixed database session expiration.
- [ ] Verify access tokens remain absent from localStorage.
- [ ] Verify access tokens remain absent from sessionStorage.
- [ ] Verify refresh secrets remain absent from JavaScript-accessible storage.
- [ ] Verify session revision identifiers contain no credentials.
- [ ] Verify authentication responses use appropriate cache headers.
- [ ] Review sensitive information in application logs.

Browser-managed HttpOnly cookies restrict ordinary
JavaScript access to refresh credentials.

In-memory access tokens remain exposed to malicious
JavaScript executing in the application context.

## 38. Database Security Verification

- [ ] Verify database revision matches Alembic head.
- [ ] Verify model and migration consistency.
- [ ] Verify database account permissions.
- [ ] Verify normalized email uniqueness.
- [ ] Verify user-role relationship integrity.
- [ ] Verify session ownership relationships.
- [ ] Verify refresh token hash storage.
- [ ] Verify consumed-token history integrity.
- [ ] Verify transaction rollback behavior.
- [ ] Verify rejected logins create no sessions.
- [ ] Verify concurrent refresh transaction behavior.
- [ ] Verify session revocation persistence.
- [ ] Review expired-session retention.
- [ ] Review consumed-token history retention.
- [ ] Review database backup protection.
- [ ] Verify database backup and restore procedures.
- [ ] Verify production database connectivity.

Expected migration head:

```text
d723f7e6d4cc
```

See [Database Design](../database/database-design.md)
for detailed schema information.

## 39. Production Security Verification

### 39.1 Environment and Infrastructure

- [ ] Verify DEBUG=false.
- [ ] Verify production HTTPS termination.
- [ ] Verify TLS certificate configuration.
- [ ] Verify strong JWT signing secret.
- [ ] Verify environment-based secret configuration.
- [ ] Verify explicit production trusted origins.
- [ ] Verify secure database connectivity.
- [ ] Verify restricted database network exposure.
- [ ] Verify restricted Redis network exposure.
- [ ] Verify reverse-proxy trust configuration.
- [ ] Verify authentication rate-limit client identification.
- [ ] Verify service health checks.
- [ ] Verify deployment restart behavior.

### 39.2 Application Security

- [ ] Review password hashing configuration.
- [ ] Review login timing mitigation.
- [ ] Review registration account enumeration.
- [ ] Review JWT validation.
- [ ] Review refresh token lifecycle.
- [ ] Review server-side authorization.
- [ ] Review CSRF protection scope.
- [ ] Review sensitive response fields.
- [ ] Review authentication cache-control behavior.
- [ ] Review production logging.
- [ ] Review cross-site scripting exposure.
- [ ] Review production security headers.
- [ ] Review interactive API documentation exposure.
- [ ] Review dependency vulnerabilities.
- [ ] Document outstanding security risks.

### 39.3 Production Deployment Acceptance

- [ ] Verify backend production container.
- [ ] Verify frontend production container.
- [ ] Verify Nginx configuration.
- [ ] Verify API reverse proxy.
- [ ] Verify client-side routing fallback.
- [ ] Verify PostgreSQL persistence.
- [ ] Verify migration procedure.
- [ ] Verify environment configuration.
- [ ] Verify authentication through deployed HTTPS.
- [ ] Verify browser session restoration.
- [ ] Verify deployed cross-tab session coordination.
- [ ] Verify production logout and revocation.

## 40. Known Security Review Items

The following table consolidates outstanding security
and deployment considerations.

| Area | Review item |
|---|---|
| Backend dependencies | PyJWT and redis declarations are missing from the reviewed remote manifest |
| Login timing | Equivalent verification counts are tested; identical response timing is unverified |
| Registration | Duplicate email responses may reveal account existence |
| Password hashing | Argon2id configuration requires final parameter review |
| Password policy | Minimum length and password policy require final review |
| JWT configuration | Signing secret entropy and configured claims require production verification |
| Authentication state | In-memory tokens remain exposed to malicious same-origin JavaScript |
| Refresh rotation | Actual browser concurrency remains unverified |
| Browser locking | Authentication coordination depends on browser capabilities |
| Browser storage | Blocked storage reads prevent sign-in and restoration until storage is available |
| Session revocation | Failed logout can leave revocation unconfirmed |
| Session expiration | Browser cookie lifetime can exceed remaining database session lifetime |
| CSRF | Current endpoint scope requires review |
| Rate limiting | Current limits are endpoint-specific and IP-based |
| Redis failure | HTTP 503 behavior requires dedicated acceptance testing |
| Redis persistence | Rate-limit counters are lost after restart |
| Role synchronization | Frontend role state may temporarily become outdated |
| Database retention | Automated expired-session cleanup is not implemented |
| Logging | Application-wide sensitive information review remains pending |
| API documentation | Production exposure requires review |
| Production configuration | HTTPS, secrets and infrastructure require verification |
| Future authentication | MFA, password recovery and email verification are outside v1 scope |

Outstanding findings should be evaluated according
to their actual security impact and release relevance.

Any unresolved release-blocking security or correctness
issue must be addressed before publishing v1.0.0.

Future features remain outside the current scope
unless required to resolve such an issue.

## 41. Verification Commands

### 41.1 Start Backend Infrastructure

From the repository root:

```bash
docker compose up -d
docker compose ps
```

### 41.2 Install Backend Dependencies

From the backend directory with an activated
Python virtual environment:

```bash
python -m pip install -r requirements.txt
python -m pip check
```

Confirm the dependency manifest includes PyJWT
and redis before final clean-installation testing.

### 41.3 Discover Backend Tests

```bash
python -m pytest tests/ --collect-only -q
```

### 41.4 Run Backend Regression Tests

```bash
DEBUG=false python -m pytest tests/ -v
```

### 41.5 Run Individual Backend Security Suites

```bash
DEBUG=false python -m pytest tests/test_login_rejection.py -v

DEBUG=false python -m pytest tests/test_sessions.py -v

DEBUG=false python -m pytest tests/test_refresh_security.py -v

DEBUG=false python -m pytest tests/test_rbac.py -v

DEBUG=false python -m pytest tests/test_rate_limit.py -v
```

### 41.6 Verify Database Migrations

```bash
python -m alembic heads
python -m alembic current
python -m alembic history
python -m alembic check
```

Apply pending migrations to the intended disposable
or authorized development database:

```bash
python -m alembic upgrade head
```

### 41.7 Initialize Required Roles

```bash
python -m app.db.seed_roles
```

### 41.8 Start Backend Development Server

```bash
python -m uvicorn app.main:app --reload --port 8000
```

Use development settings appropriate for local HTTP
browser testing.

### 41.9 Install Frontend Dependencies

From the frontend directory:

```bash
npm ci
```

### 41.10 Run TypeScript Checks

```bash
npx tsc --noEmit -p tsconfig.app.json

npx tsc --noEmit -p tsconfig.spec.json
```

### 41.11 Run Frontend Regression Tests

```bash
npm test -- --watch=false
```

### 41.12 Run Individual Frontend Security Suites

```bash
npm test -- --watch=false \
  --include=src/app/core/services/auth-tab.spec.ts

npm test -- --watch=false \
  --include=src/app/core/guards/auth-guards.spec.ts

npm test -- --watch=false \
  --include=src/app/core/utils/return-url.spec.ts

npm test -- --watch=false \
  --include=src/app/core/interceptors/errorInterceptor.spec.ts
```

### 41.13 Angular Production Build

```bash
npm run build -- --configuration production
```

### 41.14 Frontend Dependency Audit

```bash
npm audit
```

### 41.15 Start Frontend Development Server

```bash
npm start
```

## 42. Test Execution Records

Every important verification run should record
its environment and observed result.

### 42.1 Test Run Template

| Field | Value |
|---|---|
| Date | |
| Git branch | |
| Git commit | |
| Test environment | |
| Backend configuration | |
| Python version | |
| Node.js version | |
| Browser and version | |
| PostgreSQL version | |
| Redis version | |
| Command executed | |
| Tests collected | |
| Tests passed | |
| Tests failed | |
| Tests skipped | |
| Execution time | |
| Dependency audit result | |
| Outstanding findings | |

### 42.2 Individual Acceptance Test Record

| Field | Value |
|---|---|
| Test ID | |
| Scenario | |
| Preconditions | |
| Steps executed | |
| Expected result | |
| Actual result | |
| Status | Pass / Fail / Blocked |
| Evidence | |
| Related issue | |
| Retest result | |

Do not include plaintext passwords, access tokens,
refresh tokens, signing keys or sensitive production
data in recorded evidence.

## 43. Step 26 — Continuous Integration

Continuous integration remains planned.

The CI pipeline should provide repeatable automated
verification for the release candidate.

### 43.1 Planned Backend Checks

- Install dependencies from requirements.txt.
- Verify dependency consistency.
- Prepare isolated PostgreSQL infrastructure.
- Prepare isolated Redis infrastructure.
- Configure temporary test secrets.
- Execute backend regression tests.
- Verify database migrations.

### 43.2 Planned Frontend Checks

- Install dependencies using npm ci.
- Run application TypeScript compilation.
- Run test TypeScript compilation.
- Execute the frontend regression suite.
- Generate the Angular production build.
- Review dependency audit findings.

### 43.3 Planned Container Checks

- Build the backend container.
- Build the frontend container.
- Validate Docker Compose configuration.
- Verify required container health checks.
- Verify basic application startup.

### 43.4 Suggested CI Workflow

```mermaid
flowchart TD
    Change["Pull request"] --> Backend["Backend verification"]
    Change --> Frontend["Frontend verification"]

    Backend --> Build["Container build checks"]
    Frontend --> Build

    Build --> Result{"Required checks passed?"}
    Result -->|Yes| Review["Ready for review"]
    Result -->|No| Fix["Resolve verification failures"]
```

- [ ] Implement GitHub Actions workflow.
- [ ] Verify backend CI jobs.
- [ ] Verify frontend CI jobs.
- [ ] Verify container build jobs.
- [ ] Configure appropriate required checks.
- [ ] Document CI execution and failure handling.

## 44. Release Acceptance Criteria

The v1.0.0 release requires evidence that the
planned application scope is complete and verified.

### 44.1 Automated Verification

- [x] Backend development regression baseline.
- [x] Frontend development regression baseline.
- [x] Application TypeScript compilation.
- [x] Test TypeScript compilation.
- [x] Angular production build.
- [x] Development npm audit.
- [ ] Reconcile backend dependency declarations.
- [ ] Verify release-candidate clean installation.
- [ ] Run final backend regression suite.
- [ ] Run final frontend regression suite.
- [ ] Verify release-candidate production build.
- [ ] Review release-candidate dependencies.

### 44.2 Full-Stack Verification

- [ ] User registration and login.
- [ ] Authentication session restoration.
- [ ] Automatic access token refresh.
- [ ] Refresh token rotation.
- [ ] Logout and session revocation.
- [ ] Authentication race protection.
- [ ] Real browser cross-tab coordination.
- [ ] Protected route access.
- [ ] Server-side RBAC.
- [ ] Administration functionality.
- [ ] Responsive application navigation.
- [ ] Dynamic error pages.
- [ ] Contextual error handling.
- [ ] Record completed acceptance results.

### 44.3 Deployment Verification

- [ ] Backend and frontend production containers.
- [ ] Full-stack Docker Compose configuration.
- [ ] Nginx routing and API proxy.
- [ ] Environment configuration.
- [ ] Database migration execution.
- [ ] Database persistence.
- [ ] Service health checks.
- [ ] Production HTTPS.
- [ ] Secure refresh cookies.
- [ ] Deployment restart behavior.
- [ ] Production authentication acceptance.

### 44.4 Security Review

- [ ] Review authentication controls.
- [ ] Review authorization controls.
- [ ] Review session management.
- [ ] Review CSRF and CORS.
- [ ] Review rate limiting.
- [ ] Review credentials and secret handling.
- [ ] Review application logs.
- [ ] Review dependency vulnerabilities.
- [ ] Review infrastructure security.
- [ ] Document remaining security risks.
- [ ] Resolve release-blocking findings.

### 44.5 Documentation and Release

- [ ] Finalize README.md.
- [ ] Finalize TODO.md.
- [ ] Finalize architecture documentation.
- [ ] Finalize database documentation.
- [ ] Finalize security documentation.
- [ ] Record final verification results.
- [ ] Complete CI verification.
- [ ] Prepare release notes.
- [ ] Review outstanding pull requests.
- [ ] Confirm release acceptance criteria.
- [ ] Create v1.0.0 Git tag.
- [ ] Publish v1.0.0 GitHub release.

## 45. Current Verification Status

December 13 local HTTP checks with DEBUG=false confirmed public /health returned 200.
Public /docs, /redoc, /openapi.json and /health/db returned 404.
The loopback internal app returned 200 for /health/db. Production isolation is pending.

| Area | Status |
|---|---|
| Backend implementation | Completed |
| Backend HTTPS test configuration | Completed |
| Login timing protection | Completed |
| Backend dependency manifest | Outstanding reconciliation |
| Backend development tests | 78 passed |
| Frontend feature implementation | Completed |
| Frontend automated verification | Completed through PR #15 |
| Frontend development tests | 543 passed |
| Total passing automated tests | 621 |
| Application TypeScript compilation | Passed |
| Test TypeScript compilation | Passed |
| Angular production build | Passed |
| npm audit | 0 vulnerabilities reported |
| Documentation synchronization | In progress |
| Full-stack integration testing | Reviewed |
| Final application security verification | Pending |
| Production deployment | Pending |
| Continuous integration | Planned |
| v1.0.0 release | Pending |

## 46. Security Standards and References

The project uses the following security references:

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [RFC 7519 — JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519.html)
- [RFC 9700 — OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700.html)

Security references guide implementation and
verification activities.

Auth Practice implements a custom authentication API.

Formal OWASP compliance, independent penetration
testing and security certification have not been
established.

## 47. Current Development Checkpoint

Date: December 13, 2026.

Completed development work:

- Backend authentication implementation.
- Backend session management.
- Backend role-based authorization.
- Backend login timing protection.
- HTTPS backend test configuration.
- Backend regression baseline.
- Angular authentication core.
- Planned v1 frontend pages.
- Frontend automated verification.
- TypeScript compilation.
- Angular production build.
- Frontend dependency audit.

Current reported verification baseline:

- 78 passing backend tests.
- 543 passing frontend tests.
- 621 tests across the two recorded runs.

Current activity:

- Continue Step 24 security verification using the dated plan in TODO.md.

Subsequent release phases:

- Step 24 — Final security verification.
- Step 25 — Deployment preparation.
- Step 26 — Continuous integration.
- Step 27 — Final release.

Target:

Complete Auth Practice v1.0.0 without unnecessary
scope expansion, while resolving outstanding
release-blocking security and correctness issues.

## 48. Related Documentation

- [Authentication and Session Lifecycle](authentication.md)
- [Role-Based Authorization](authorization.md)
- [Backend Architecture](../architecture/backend-architecture.md)
- [Frontend Architecture](../architecture/frontend-architecture.md)
- [Database Design](../database/database-design.md)
- [Project Roadmap](../../TODO.md)
- [Project README](../../README.md)
