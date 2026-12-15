
# Auth Practice — V1.0.0 Roadmap

Last updated: December 15, 2026.

## v1.0.1 security update

- [x] Add account throttling, generic registration responses and an Angular-compatible CSP.
- [x] Add operator password resets and admin grants with session revocation.
- [x] Implement manual JWT key rotation, DNS origin support and optional EC2 patch automation.
- [x] Run 82 backend tests and 543 frontend tests in CI.
- [ ] Confirm the live host upgrade, renewal dry run and external login after deployment.

See [operator procedures](docs/security/v1.0.1.md). A domain, verified email delivery and external monitoring require operator configuration. The following v1.0.0 record is historical.

## v1.0.0 development status

- Published release: [v1.0.0](https://github.com/mustafataha5/auth-practice/releases/tag/v1.0.0) at 9b4904f
- Backend API version: 0.1.0
- Backend feature implementation: Completed
- Frontend feature implementation: Completed
- Backend corrections: Completed through PR #14
- Frontend automated verification: Completed through PR #15
- Security hardening part 1 merged in PR #22. Part 2 merged in PR #23.
- Full-stack integration testing: Reviewed and repeated in Chrome on the CI stack
- Security verification: Passed for the Docker demo scope. No independent audit.
- Deployment and release: Public GHCR demo and GitHub release. AWS hosting deferred

### Latest Verification Baseline

[CI run 49537381887](https://github.com/mustafataha5/auth-practice/actions/runs/49537381887) verified the production build on an isolated HTTPS stack. Chrome checks are separate from the 621 regression tests. Hosted production is outside v1 scope. The release workflow records anonymous installation and publication results.

| Verification | Result |
|---|---|
| Backend test files | 11 |
| Backend tests | 78 passed |
| Frontend test files | 24 |
| Frontend tests | 543 passed |
| Total automated tests | 621 recorded |
| Backend test configuration | DEBUG=false |
| TypeScript application compilation | Passed |
| TypeScript test compilation | Passed |
| Angular production build | Passed |
| npm audit | 0 vulnerabilities reported |
| Initial production bundle | 338.06 kB |
| Estimated initial transfer size | 89.02 kB |

Frontend automated verification was merged through PR #15.

Passing automated tests establish the verified behavior
of the tested workflows. External hosting is deferred.

## Phase 1 — Backend Foundation

- [x] FastAPI application
- [x] PostgreSQL database
- [x] Database models and migrations
- [x] Registration
- [x] Login
- [x] JWT access tokens
- [x] Argon2id password hashing
- [x] Refresh token rotation
- [x] Token reuse detection
- [x] Logout and session revocation
- [x] CSRF protection
- [x] Redis-backed rate limiting
- [x] Role-based authorization
- [x] Read-only admin endpoints
- [x] Initial backend test baseline
- [x] Backend correction regression testing
- [x] Final release-candidate backend regression testing

### Backend Corrections — Phase A

Completed on December 12, 2026.

#### A.1 — Backend Dependencies

- [x] Declare PyJWT in requirements.txt
- [x] Declare redis in requirements.txt
- [x] Verify clean dependency installation
- [x] Verify dependency consistency
- [x] Verify database migrations
- [x] Verify PostgreSQL and Redis connectivity

#### A.2 — HTTPS Test Configuration

- [x] Configure the backend TestClient to use HTTPS
- [x] Preserve production Secure cookie behavior
- [x] Verify refresh token rotation with DEBUG=false
- [x] Verify logout and session revocation with DEBUG=false
- [x] Run the complete backend regression suite

#### A.3 — Login Timing Protection

- [x] Generate a dummy password hash once per process
- [x] Verify passwords for unknown accounts
- [x] Verify passwords for inactive accounts
- [x] Perform one password verification per login attempt
- [x] Preserve generic invalid-credential responses
- [x] Add unknown-account regression tests
- [x] Add inactive-account regression tests
- [x] Add incorrect-password regression tests
- [x] Verify rejected logins issue no refresh cookie
- [x] Verify rejected logins create no session
- [x] Run backend regression tests with DEBUG=false
- [x] Merge backend corrections

Latest reported backend result:

- Test files: 6
- Tests passed: 33
- Tests failed: 0
- Execution time: 4.04 seconds

Login timing protection reduces potential account
enumeration through password verification timing.

Identical response timing across all login scenarios
has not been established.

## Phase 2 — Angular Authentication Core

- [x] Environment configuration
- [x] Typed models
- [x] AuthService
- [x] AdminService
- [x] AuthStore
- [x] AuthInterceptor
- [x] TokenRefreshService
- [x] RefreshInterceptor
- [x] AuthLifecycleService
- [x] AuthTabService
- [x] AuthFacade
- [x] Startup session initialization
- [x] Authentication guard
- [x] Guest guard
- [x] Role guard
- [x] Return URL validation
- [x] Global error interceptor
- [x] Dynamic error pages
- [x] Backend role-name normalization

Implementation and automated authentication-core
verification are completed.

Chrome session checks passed in the disposable CI stack. Repeat using the published images.

## Authentication UI — Implemented

- [x] Login page (PR #5)
- [x] Registration page (PR #6)
- [x] Reactive forms and validation
- [x] Contextual error handling
- [x] Submission and loading states
- [x] Safe return URL handling
- [x] Registration success state
- [x] Manual authentication checks reported
- [x] Automated login behavior testing
- [x] Automated registration behavior testing
- [x] Complete browser acceptance testing

## Step 16 — Application Layout

Implementation merged in PR #7.

- [x] Typed navigation models and configuration
- [x] Shared SVG icon component
- [x] Responsive sidebar
- [x] Collapsible desktop sidebar
- [x] Sidebar preference persistence
- [x] Responsive mobile navigation
- [x] Header and account dropdown
- [x] Role-based navigation visibility
- [x] Protected application layout
- [x] Dynamic page titles
- [x] Secure logout integration
- [x] Logout failure warning
- [x] Initial dashboard page
- [x] Documentation updates
- [x] Manual desktop and mobile verification reported
- [x] Automated logout behavior testing
- [x] Automated role-based navigation testing
- [x] Production build verification
- [x] Final browser regression testing

## Step 17 — User Dashboard

Implementation completed.

- [x] Authenticated user dashboard
- [x] Display account email
- [x] Display current roles
- [x] Display session status
- [x] Display account active/inactive status
- [x] Display account creation date
- [x] Profile quick link
- [x] Role-aware administration quick link
- [x] Responsive dashboard design
- [x] Final dashboard acceptance testing

## Step 18 — Profile Page

Implementation merged through PR #9.

- [x] Read-only user profile page
- [x] Account details
- [x] Role information
- [x] Protected profile route
- [x] Enabled profile navigation item
- [x] Authentication state integration
- [x] Final profile acceptance testing

## Step 19 — Admin Dashboard

Implementation merged through PR #9.

- [x] Admin dashboard component
- [x] Total user statistics
- [x] Active user statistics
- [x] Administrator statistics
- [x] Admin role guard
- [x] Protected administration route
- [x] Enabled administration navigation
- [x] Loading and error states
- [x] Request timeout handling
- [x] Lifecycle-aware subscription cleanup
- [x] Final administration acceptance testing

## Step 20 — Admin Users

Implementation merged through PR #9.

- [x] Read-only user listing
- [x] Display user email
- [x] Display account status
- [x] Offset-based API pagination
- [x] Previous and next page navigation
- [x] Page-local email search
- [x] Page-local account status filtering
- [x] Loading and error states
- [x] Request timeout handling
- [x] Admin-only route protection
- [x] Enabled users navigation
- [x] Standardized admin/users directory naming
- [x] Final user listing acceptance testing

## Step 21 — Documentation

Status: Completed.

Branch: docs/update-v1-documentation

- [x] Update README.md
- [x] Update TODO.md
- [x] Update frontend architecture documentation
- [x] Review backend architecture documentation
- [x] Review database design documentation
- [x] Update authentication documentation
- [x] Update authorization documentation
- [x] Update security testing documentation
- [x] Review documentation consistency
- [x] Merge documentation pull request

## Step 22 — Frontend Verification

Status: Completed.

Completed on December 12, 2026.

Branch: test/frontend-verification-final

Merged through PR #15.

### Latest Verification Results

- Test files: 24 passed
- Tests: 522 passed
- Failed tests: 0
- Execution time: 14.49 seconds
- TypeScript application compilation: Passed
- TypeScript test compilation: Passed
- Angular production build: Passed
- npm audit: 0 vulnerabilities reported

### Baseline Verification

- [x] Resolve outdated generated test imports
- [x] Resolve outdated application template tests
- [x] Resolve missing browser API mocks
- [x] Restore existing frontend test baseline
- [x] Run existing frontend unit tests

### Authentication Core

- [x] AuthStore unit tests
- [x] AuthService unit tests
- [x] TokenRefreshService unit tests
- [x] AuthLifecycleService unit tests
- [x] AuthFacade unit tests
- [x] AuthInterceptor unit tests
- [x] RefreshInterceptor unit tests
- [x] API URL validation utility tests

### Step 22.1 — Cross-Tab Session Coordination

- [x] AuthTabService unit tests
- [x] Session revision publication
- [x] BroadcastChannel synchronization
- [x] Storage event synchronization
- [x] Stale session invalidation
- [x] Exclusive Web Locks acquisition
- [x] Lock acquisition timeout
- [x] Missing Web Locks handling
- [x] Operation error propagation
- [x] Timer and listener cleanup

### Step 22.2 — Authorization and Routing

- [x] Authentication guard tests
- [x] Guest guard tests
- [x] Role guard tests
- [x] Authentication readiness tests
- [x] Unauthorized route redirection
- [x] Protected return URL preservation
- [x] Invalid role configuration rejection

### Step 22.3 — Safe Return URL Validation

- [x] Allowlisted internal route validation
- [x] Missing and invalid return URL handling
- [x] External URL rejection
- [x] Encoded and malformed URL rejection
- [x] Non-allowlisted route rejection
- [x] Query string and fragment handling

### Step 22.4 — Global Error Interceptor

- [x] Successful response forwarding
- [x] HTTP error propagation
- [x] Development-only error logging
- [x] Production logging restrictions
- [x] Sensitive request information excluded from logs
- [x] Unexpected error handling
- [x] Failed request retry prevention

### Step 22.5 — Critical Authentication UI Behavior

#### Login

- [x] Form initialization
- [x] Form validation
- [x] Password visibility
- [x] Credential submission
- [x] Duplicate submission prevention
- [x] Authentication busy-state handling
- [x] Successful authentication redirects
- [x] Safe return URL integration
- [x] Password cleanup
- [x] Authentication error handling
- [x] Session change handling
- [x] Logout failure warning dismissal
- [x] Lifecycle cleanup

#### Registration

- [x] Form initialization
- [x] Email and password validation
- [x] Password confirmation validation
- [x] Password length boundaries
- [x] Password length feedback
- [x] Independent password visibility
- [x] Registration payload validation
- [x] Duplicate submission prevention
- [x] Successful registration handling
- [x] Form cleanup
- [x] Registration error handling
- [x] Navigation to login
- [x] Lifecycle cleanup

#### Logout and Application Layout

- [x] Successful logout behavior
- [x] Logout navigation
- [x] Mobile sidebar cleanup
- [x] Concurrent logout prevention
- [x] Authentication busy-state handling
- [x] Pending logout state
- [x] Pending navigation state
- [x] Logout failure notification
- [x] Navigation error and cancellation handling

### Step 22.6 — Role-Based Navigation

- [x] Regular user navigation
- [x] Administrator navigation
- [x] Unauthenticated navigation restrictions
- [x] Dynamic role assignment handling
- [x] Dynamic role revocation handling
- [x] Unknown and duplicate role handling
- [x] Account role labels
- [x] User avatar initials
- [x] Sidebar interaction events
- [x] Sidebar collapsed input

Detailed administration page behavior is scheduled
for Step 23 full-stack integration testing.

### Step 22.7 — Final Verification

- [x] Run TypeScript application compilation
- [x] Run TypeScript test compilation
- [x] Run complete frontend regression suite
- [x] Run Angular production build
- [x] Run npm dependency audit
- [x] Resolve observed frontend test failures
- [x] Review and merge frontend verification pull request

### Frontend Test Progress

| Verification stage | Passing tests |
|---|---:|
| Initial baseline | 298 |
| AuthTabService | 311 |
| Route guards | 328 |
| Safe return URL | 372 |
| Global error interceptor | 398 |
| Login behavior | 432 |
| Registration behavior | 478 |
| Logout behavior | 492 |
| Role-based navigation | 522 |

Net new frontend tests: 224.

### Production Build Baseline

| Bundle | Raw size | Estimated transfer size |
|---|---:|---:|
| Main JavaScript | 303.69 kB | 82.07 kB |
| Styles | 26.43 kB | 4.98 kB |
| Initial total | 330.12 kB | 87.05 kB |

Application bundle generation completed in 6.801 seconds.

Authentication pages, application layout, dashboards,
profile, administration users and error pages use
lazy-loaded chunks.

### Step 22 — Verification Limitations

- Frontend tests use simulated browser APIs and dependencies.
- Real cross-tab coordination requires browser acceptance testing.
- Frontend route guards supplement backend authorization.
- CI now exercises the administration pages in Chrome.
- npm audit results apply to the dependency state at the time of execution.
- Automated verification does not constitute a formal security audit.

## Documentation Synchronization

Status: Merged.

Branch: docs/v1-verification-checkpoint

Synchronize documentation after the backend corrections
and the completed frontend verification phase.

- [x] Update TODO.md
- [x] Update README.md
- [x] Review backend architecture documentation
- [x] Update frontend architecture documentation
- [x] Review database design documentation
- [x] Update authentication documentation
- [x] Update authorization documentation
- [x] Update security testing documentation
- [x] Reconcile test counts and verification results
- [x] Document known security limitations
- [x] Review documentation consistency
- [x] Merge documentation pull request

## Step 23 — Full-Stack Integration Testing

Status: Reviewed on 735668e. Admin controls now disappear on an admin 403 without reload.

### Authentication

- [x] Registration with valid credentials
- [x] Registration with invalid credentials
- [x] Duplicate email registration
- [x] Successful login
- [x] Invalid credential handling
- [x] Inactive account login rejection
- [x] Logout and session revocation
- [x] Session restoration after page reload
- [x] Automatic access token refresh
- [x] Expired or invalid session handling
- [x] Concurrent protected API requests
- [x] Cross-tab login and logout coordination
- [x] Login, logout and refresh race conditions

### Authorization

- [x] Guest access to protected routes is denied
- [x] Authenticated users can access their dashboard
- [x] Authenticated users can access their profile
- [x] Regular users cannot access administration routes
- [x] Regular users cannot access admin API endpoints
- [x] Administrators can access statistics
- [x] Administrators can access user listings
- [x] Direct URL navigation respects authorization rules
- [x] User role names are handled consistently
- [x] Role revocation takes effect on protected API requests

### Application UI

- [x] Desktop and mobile navigation
- [x] Dashboard and profile rendering
- [x] Admin statistics rendering
- [x] User pagination
- [x] Page-local search and filtering
- [x] Loading and empty states
- [x] API error handling
- [x] All supported dynamic error pages
- [x] Unknown route handling
- [x] Logout failure notification

### Integration Acceptance

- [x] Verify frontend and backend API compatibility
- [x] Verify browser cookie behavior
- [x] Verify real browser cross-tab locking
- [x] Verify application behavior after API interruption
- [x] Record integration acceptance results
- No open release blocker identified in the tested scenarios.

## Step 24 — Security Verification

Status: Step 24.5 passed locally. The public image demo passed on December 15.

### December 13–17, 2026 work plan

Dates are targets. Use Steps 24–27 below for shared checks and release gates.

#### Sunday 13 — Security hardening, part 1 (2–3 hours)

Branch: `fix/security-hardening`

- [x] Review PR #21 and reconcile this roadmap.
- [x] Remove unused JWT_ALGORITHM configuration. Keep HS256 pinned.
- [x] Extend CSRF checks to login and registration.
- [x] Update Angular requests and test both flows.
- [x] Disable Swagger, ReDoc and OpenAPI by default in production.
- [x] Restrict /health/db to internal infrastructure.
- [x] Run affected backend and frontend tests.
- [x] Save changes and synchronize documentation.

#### Monday 14 — Security hardening, part 2 (3–5 hours)

Branch: `fix/security-hardening-part-2` from b2c3ab4.

- [x] Upgrade outdated password hashes after successful authentication.
- [x] Add Redis rate limiting to refresh.
- [x] Review minimum password length and existing account compatibility.
- [x] Block common passwords at registration.
- [x] Test new controls and run full regression suites.
- [x] Update security documentation and review before merging.

#### Tuesday 15 — Backend coverage and migrations (4–6 hours)

Branches: `test/backend-security-coverage`, `test/database-migrations`

- [x] Test expired refresh sessions and deactivated users during refresh.
- [x] Test expired JWTs, incorrect token types and session ID mismatches.
- [x] Test Redis outages and HTTP 503 responses.
- [x] Test malformed refresh cookies and registration rate limits. Refresh limits covered on December 14.
- [x] Apply Alembic migrations to empty PostgreSQL and compare with models.
- [x] Run the full backend suite and update security-testing.md before review and merge.

#### Wednesday 16 — Dependencies and production deployment (4–6 hours)

Branches: `build/dependency-cleanup`, `build/production-docker`

- [x] Separate runtime and development dependencies.
- [x] Investigate httpx2 and httpcore2 and verify a clean install.
- [x] Run pip-audit and npm audit.
- [x] Complete local Docker deployment verification.
- [x] Verify trusted proxy headers, client IP handling and network isolation on the CI stack.
- [x] Update deployment documentation.

#### Thursday 17 — CI, acceptance and release (3–5 hours)

Branches: `ci/github-actions`, `docs/v1-release-readiness`

- [x] Complete Step 26 with PostgreSQL and Redis services, migration checks and dependency audits.
- [x] Repeat browser registration, login, logout, restoration and automatic refresh.
- [x] Repeat concurrent requests, cross-tab sessions, admin access and denial checks.
- [x] Verify a clean anonymous installation of both published images.
- [x] Review the release candidate and complete Step 27 only after approval.

### Verification criteria

Use OWASP Top 10, ASVS and the OWASP Cheat Sheet Series
as reference guidelines.

### Authentication and Session Security

- [x] Verify password hashing configuration
- [x] Review login timing protection
- [x] Verify JWT signature and expiration validation
- [x] Verify refresh token rotation
- [x] Verify refresh token reuse detection
- [x] Verify session revocation
- [x] Verify HttpOnly refresh cookie configuration
- [x] Verify production Secure and SameSite cookie settings
- [x] Verify access tokens are not stored in persistent browser storage

### Access Control and Request Security

- [x] Verify backend role enforcement
- [x] Verify unauthorized API requests are rejected
- [x] Verify CSRF protection
- [x] Verify trusted-origin validation
- [x] Verify CORS configuration
- [x] Verify rate limiting
- [x] Verify safe return URL validation
- [x] Review sensitive information exposure
- [x] Review application logging for credentials and tokens

### Security Review

- [x] Review backend and frontend dependencies
- [x] Review backend dependency vulnerabilities
- [x] Review frontend dependency audit results
- [x] Review environment variable handling
- [x] Review security-related configuration
- [x] Run backend security regression tests
- [x] Review frontend security regression tests
- [x] Document known security limitations
- [x] Review release-blocking security findings (none open in the Docker demo scope)

Completion of this checklist does not constitute formal
OWASP compliance or an independent security audit.

## Step 25 — Deployment Preparation

Status: Local persistence and CI browser acceptance passed. External deployment is deferred.

### Docker

- [x] Backend production Dockerfile
- [x] Frontend multi-stage production Dockerfile
- [x] Nginx configuration for the Angular application
- [x] Angular client-side routing fallback
- [x] Full-stack Docker Compose configuration
- [x] Backend and frontend service health checks
- [x] PostgreSQL and Redis development health checks
- [x] PostgreSQL named volume configuration
- [x] Verify database persistence after container recreation
- [x] Environment variable configuration
- [x] Tracked .env.example without real secrets
- [x] Database migration procedure
- [x] Verify cookie settings and HTTPS using the GHCR demo
- [x] Validate full-stack container deployment

## Step 26 — CI/CD

Status: All three CI jobs passed. Publication requires anonymous pulls, matching digests and Chrome acceptance. Repository-wide protection rules have not been verified.

- [x] GitHub Actions workflow
- [x] Automated backend regression tests
- [x] Automated frontend tests
- [x] TypeScript application compilation
- [x] TypeScript test compilation
- [x] Angular production build validation
- [x] Docker build validation
- [x] Prevent workflow publication with failing required checks

## Step 27 — Final Release

Status: Published on December 15, 2026. All six jobs passed in [release run 49537381887](https://github.com/mustafataha5/auth-practice/actions/runs/49537381887).

- [x] Confirm all v1 acceptance criteria
- [x] Confirm backend test results
- [x] Confirm frontend test results
- [x] Confirm full-stack integration results
- [x] Confirm deployment verification
- [x] Confirm CI validation
- [x] Review unresolved security risks
- [x] Finalize README.md
- [x] Finalize technical documentation
- [x] Finalize release notes
- [x] Review and merge outstanding pull requests
- [x] Create Git tag v1.0.0
- [x] Publish GitHub release v1.0.0

## Future Versions — Outside V1 Scope

- Hosted AWS deployment, public TLS and infrastructure acceptance

- Profile editing
- Password change and recovery
- Email verification
- Multi-factor authentication
- User administration write operations
- Role assignment management
- OAuth and OpenID Connect integration
- Advanced security monitoring
- Audit logging

Future features should not delay v1.0.0 unless required
to resolve a release-blocking security or correctness issue.

## Development Principles

- Secure by design
- Defense in depth
- Least-privilege authorization
- Backend authorization enforcement
- Separation of concerns
- Maintainability and correctness
- No unnecessary dependencies
- No unsupported security compliance claims
- Feature branches and Conventional Commits
- Documentation synchronized with implementation
- Distinguish implementation from verification

## Current Development Checkpoint

Date: December 15, 2026.

Completed:

- Backend foundation
- Angular authentication core
- All planned v1 frontend pages
- Backend corrections
- Backend regression testing
- Step 22 frontend automated verification
- Angular production build
- Frontend dependency audit

Completed release work:

- [x] Prevent automatic session restoration after an unconfirmed logout and repeat SES-09.
- [x] Complete Step 23 integration review and reconcile outstanding cases.
- [x] Complete Step 24.5 application review.
- [x] Implement and verify local HTTPS Docker deployment.
- [x] Run migration checks, both regression suites, audits and Chrome on disposable GitHub-hosted runners.
- [x] Verify public GHCR delivery and Chrome acceptance before tagging.

Outcome: Public Docker demo delivered. Hosted infrastructure is outside v1 scope.
