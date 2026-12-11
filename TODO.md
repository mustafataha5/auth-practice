
# Auth Practice — V1.0.0 Roadmap

Last updated: December 9, 2026.

## Current Development Status

- Target release: v1.0.0
- Backend API version: 0.1.0
- Backend implementation: Completed
- Frontend feature implementation: Completed through PR #9
- Integration and security verification: Pending
- Deployment and release: Pending

Checked implementation tasks indicate completed development work,
not necessarily completed security or acceptance testing.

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
- [x] Backend test baseline: 30 reported passing
- [ ] Final backend regression testing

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

Implementation completed. Final verification against the merged
frontend baseline remains pending.

## Authentication UI — Implemented

- [x] Login page (PR #5)
- [x] Registration page (PR #6)
- [x] Reactive forms and validation
- [x] Contextual error handling
- [x] Submission and loading states
- [x] Safe return URL handling
- [x] Registration success state
- [x] Manual authentication checks reported
- [ ] Complete browser acceptance testing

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
- [ ] Final build and browser regression testing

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
- [ ] Final dashboard acceptance testing

## Step 18 — Profile Page

Implementation merged through PR #9.

- [x] Read-only user profile page
- [x] Account details
- [x] Role information
- [x] Protected profile route
- [x] Enabled profile navigation item
- [x] Authentication state integration
- [ ] Final profile acceptance testing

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
- [ ] Final administration acceptance testing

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
- [ ] Final user listing acceptance testing

## Step 21 — Documentation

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

Status: In progress

Latest verified results: December 11, 2026

- Test files: 20 passed
- Tests: 298 passed
- Failed tests: 0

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
- [ ] AuthTabService unit tests

### Authorization and Routing

- [ ] Authentication guard tests
- [ ] Guest guard tests
- [ ] Role guard tests
- [ ] Safe return URL validation tests
- [ ] Global error interceptor tests

### Critical UI Behavior

- [ ] Login behavior tests
- [ ] Registration behavior tests
- [ ] Logout failure handling tests
- [ ] Role-based navigation tests
- [ ] Administration access behavior tests

### Final Verification

- [ ] Run final TypeScript application compilation
- [ ] Run final TypeScript test compilation
- [ ] Run final Angular production build
- [ ] Run complete frontend regression suite
- [ ] Resolve outstanding release-blocking defects
- [ ] Update frontend security testing documentation
- [ ] Review and merge frontend verification pull request

### Development Checkpoint

Next task: AuthTabService unit testing.

Backend services are not required for isolated frontend
unit testing.

Full-stack integration and security acceptance testing
will be performed in Steps 23 and 24.
## Step 23 — Full-Stack Integration Testing

### Authentication

- [ ] Registration with valid credentials
- [ ] Registration with invalid credentials
- [ ] Duplicate email registration
- [ ] Successful login
- [ ] Invalid credential handling
- [ ] Logout and session revocation
- [ ] Session restoration after page reload
- [ ] Automatic access token refresh
- [ ] Expired or invalid session handling
- [ ] Concurrent protected API requests
- [ ] Cross-tab login and logout coordination
- [ ] Login, logout and refresh race conditions

### Authorization

- [ ] Guest access to protected routes is denied
- [ ] Authenticated users can access their dashboard
- [ ] Authenticated users can access their profile
- [ ] Regular users cannot access administration routes
- [ ] Regular users cannot access admin API endpoints
- [ ] Administrators can access statistics
- [ ] Administrators can access user listings
- [ ] Direct URL navigation respects authorization rules
- [ ] User role names are handled consistently

### Application UI

- [ ] Desktop and mobile navigation
- [ ] Dashboard and profile rendering
- [ ] Admin statistics rendering
- [ ] User pagination
- [ ] Page-local search and filtering
- [ ] Loading and empty states
- [ ] API error handling
- [ ] All supported dynamic error pages
- [ ] Unknown route handling
- [ ] Logout failure notification

## Step 24 — Security Verification

Use OWASP Top 10, ASVS and the OWASP Cheat Sheet Series
as reference guidelines.

### Authentication and Session Security

- [ ] Verify password hashing configuration
- [ ] Verify JWT signature and expiration validation
- [ ] Verify refresh token rotation
- [ ] Verify refresh token reuse detection
- [ ] Verify session revocation
- [ ] Verify HttpOnly refresh cookie configuration
- [ ] Verify production Secure and SameSite cookie settings
- [ ] Verify access tokens are not stored in persistent browser storage

### Access Control and Request Security

- [ ] Verify backend role enforcement
- [ ] Verify unauthorized API requests are rejected
- [ ] Verify CSRF protection
- [ ] Verify trusted-origin validation
- [ ] Verify CORS configuration
- [ ] Verify rate limiting
- [ ] Verify safe return URL validation
- [ ] Review sensitive information exposure
- [ ] Review application logging for credentials and tokens

### Security Review

- [ ] Review backend and frontend dependencies
- [ ] Review environment variable handling
- [ ] Review security-related configuration
- [ ] Run backend security regression tests
- [ ] Document known security limitations
- [ ] Resolve release-blocking security findings

Completion of this checklist does not constitute formal OWASP
compliance or an independent security audit.

## Step 25 — Deployment Preparation

### Docker

- [ ] Backend production Dockerfile
- [ ] Frontend multi-stage production Dockerfile
- [ ] Nginx configuration for the Angular application
- [ ] Angular client-side routing fallback
- [ ] Full-stack Docker Compose configuration
- [ ] Service health checks
- [ ] Database volume persistence
- [ ] Environment variable configuration
- [ ] Tracked .env.example without real secrets
- [ ] Database migration procedure
- [ ] Production HTTPS and cookie configuration
- [ ] Validate full-stack container deployment

## Step 26 — CI/CD

- [ ] GitHub Actions workflow
- [ ] Automated backend regression tests
- [ ] Automated frontend tests
- [ ] Angular production build validation
- [ ] Docker build validation
- [ ] Prevent release with failing required checks

## Step 27 — Final Release

- [ ] Confirm all v1 acceptance criteria
- [ ] Confirm backend test results
- [ ] Confirm frontend test results
- [ ] Confirm full-stack integration results
- [ ] Confirm deployment verification
- [ ] Review unresolved security risks
- [ ] Finalize README.md
- [ ] Finalize technical documentation
- [ ] Finalize release notes
- [ ] Review and merge outstanding pull requests
- [ ] Create Git tag v1.0.0
- [ ] Publish GitHub release v1.0.0

## Future Versions — Outside V1 Scope

- Profile editing
- Password change and recovery
- Email verification
- Multi-factor authentication
- User administration write operations
- Role assignment management
- OAuth and OpenID Connect integration
- Advanced security monitoring
- Audit logging

Future features should not delay v1.0.0 unless required to resolve
a release-blocking security or correctness issue.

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
