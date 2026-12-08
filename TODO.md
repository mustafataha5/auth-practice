# Auth Practice — V1.0.0 TODO

**Last updated:** December 8, 2026  
**Status:** In development

## 1. Backend

- [x] PostgreSQL database and SQLAlchemy models
- [x] Registration, login and logout
- [x] Argon2id password hashing
- [x] JWT access tokens
- [x] Refresh token rotation and reuse detection
- [x] Concurrent refresh handling
- [x] Session revocation
- [x] Role-based access control
- [x] Admin users and statistics endpoints
- [x] CSRF and trusted-origin validation
- [x] Redis-backed rate limiting
- [x] Backend tests — 30/30 passed
- [ ] Verify Alembic migration workflow

## 2. Angular Authentication Core

- [x] Environment configuration
- [x] Typed API models
- [x] AuthService
- [x] AdminService
- [x] Signals AuthStore
- [x] AuthFacade
- [x] Authentication interceptor
- [x] Refresh interceptor
- [x] TokenRefreshService
- [x] AuthLifecycleService
- [x] Cross-tab session coordination
- [x] Startup session restoration
- [x] Authentication race protection
- [x] Authentication request timeouts
- [x] TypeScript compilation
- [x] Angular production build

## 3. Routing and Error Handling

- [ ] Authentication guard
- [ ] Guest guard
- [ ] Role guard
- [ ] Safe return URL handling
- [ ] Global error interceptor
- [ ] Unauthorized page (401)
- [ ] Forbidden page (403)
- [ ] Not found page (404)
- [ ] Server error page (500)

## 4. Frontend Features

### Authentication

- [ ] Login page
- [ ] Registration page
- [ ] Reactive form validation
- [ ] Authentication error messages
- [ ] Loading indicators

### User Area

- [ ] Application layout
- [ ] Navigation bar
- [ ] Protected dashboard
- [ ] User profile
- [ ] Display current user roles
- [ ] Logout action

### Admin Area

- [ ] Admin dashboard
- [ ] User statistics
- [ ] Read-only users table
- [ ] Pagination
- [ ] Loading, empty and error states

## 5. Integration and Testing

- [ ] Registration workflow
- [ ] Login and logout workflow
- [ ] Session restoration on reload
- [ ] Automatic access-token refresh
- [ ] Concurrent HTTP requests during refresh
- [ ] Cross-tab refresh coordination
- [ ] Cross-tab logout synchronization
- [ ] Expired and revoked sessions
- [ ] Authentication and guest guards
- [ ] Admin and user permissions
- [ ] Browser cookie behavior
- [ ] CORS and CSRF integration
- [ ] Critical frontend automated tests
- [ ] Final backend test run
- [ ] Final Angular production build

## 6. Infrastructure and Deployment

- [x] PostgreSQL Docker service
- [x] Redis Docker service
- [ ] Backend Dockerfile
- [ ] Frontend Dockerfile
- [ ] Full-stack Docker Compose
- [ ] Environment configuration review
- [ ] Production cookie and HTTPS configuration
- [ ] GitHub Actions CI

## 7. Documentation and Release

- [ ] Update README.md
- [ ] Update frontend architecture
- [ ] Verify backend architecture
- [ ] Update authentication documentation
- [ ] Update authorization documentation
- [ ] Update security testing documentation
- [ ] Verify database documentation
- [ ] Add application screenshots
- [ ] Final code review
- [ ] Merge remaining feature branches
- [ ] Create V1.0.0 release

## V2.0 Backlog

The following features are outside V1.0 scope:

- Dynamic roles and permissions
- Password reset
- Email verification
- Multi-factor authentication
- OAuth2 and social login
- Advanced session management
- Advanced audit logging

## Definition of Done

V1.0 is complete when all required functionality works, security-critical scenarios are verified, automated tests pass, the entire application can run through Docker Compose, and documentation reflects the actual implementation.