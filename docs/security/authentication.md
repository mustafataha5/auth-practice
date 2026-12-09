# Authentication and Session Lifecycle

**Last updated:** December 9, 2026

## Overview

Auth Practice uses short-lived JWT access tokens and
refresh-token rotation to support authenticated sessions.

The backend manages credentials, session validity and token
issuance. The Angular frontend manages local authentication
state, request coordination and session restoration.

## Backend implementation

- Email validation and normalization.
- Argon2id password hashing.
- Default user role assignment.
- JWT access-token generation and validation.
- HttpOnly refresh-token cookies.
- Refresh-token rotation.
- Refresh-token reuse detection.
- Concurrent refresh handling.
- Session revocation.
- CSRF and trusted-origin validation.
- Redis-backed rate limiting.

The intended access-token lifetime is 15 minutes.
Verify configured values before deployment.

## Login workflow

```mermaid
sequenceDiagram
    participant A as Angular
    participant F as FastAPI
    participant D as PostgreSQL
    A->>F: POST /auth/login
    F->>D: Validate credentials and create session
    F-->>A: Access token and refresh cookie
    A->>F: GET /auth/me
    F-->>A: User profile
    A->>F: GET /users/me/roles
    F-->>A: User roles
```

The Angular authentication core coordinates the authentication
workflow and updates the authentication store.

## Token storage

| Token | Location | Purpose |
|---|---|---|
| Access token | Angular memory via Signals | Bearer authentication |
| Refresh token | HttpOnly browser cookie | Renew authenticated session |

Authentication tokens must not be persisted in localStorage
or sessionStorage.

Production cookie attributes, including Secure, HttpOnly,
SameSite, Path and expiration, require deployment verification.

## Automatic token refresh

```mermaid
sequenceDiagram
    participant A as Angular
    participant F as FastAPI
    A->>F: Protected GET request
    F-->>A: HTTP 401
    A->>F: POST /auth/refresh
    F-->>A: New access token and rotated cookie
    A->>F: Retry original GET once
    F-->>A: Response
```

The Angular refresh interceptor and TokenRefreshService
coordinate eligible refresh operations.

Implemented mechanisms include:

- Shared in-flight refresh requests.
- Concurrent request coordination.
- Handling late 401 responses.
- Updating the current access token.
- Limited request retries.
- Authentication failure handling.
- Request timeouts.

No automatic refresh is attempted for HTTP 403 responses
or excluded public authentication endpoints.

## Rotation and reuse detection

The backend rotates refresh tokens when a valid refresh
request succeeds.

Reported backend tests cover:

- Consumed-token reuse and session revocation.
- Unknown refresh-token secrets.
- Concurrent refresh requests.

The frontend coordinates refresh requests to reduce
unintended refresh-token reuse.

Actual browser concurrency behavior still requires testing.

## Authentication lifecycle

AuthFacade and AuthLifecycleService provide centralized
authentication workflow and lifecycle management.

The implementation includes protection against stale
authentication responses during:

- Login.
- Logout.
- Token refresh.
- Session restoration.
- Account changes.

Browser tests must confirm that requests belonging to an older
session cannot update or replay under a newer identity.

## Startup session restoration

Angular implements automatic session restoration during
application initialization.

The expected workflow is:

1. Application startup begins.
2. Attempt session recovery using the refresh cookie.
3. Receive a valid access token when recovery succeeds.
4. Retrieve the authenticated user and roles.
5. Update authentication state.
6. Complete initialization.

Invalid or expired sessions must not grant authenticated
access.

## Cross-tab coordination

Cross-tab authentication coordination is implemented to
support consistent session behavior across browser tabs.

Integration tests must verify:

- Concurrent token refresh.
- Logout synchronization.
- Account changes.
- Simultaneous authentication operations.
- Prevention of stale authentication state.

Implementation does not imply that all browser race
conditions have been verified.

## Logout

Backend logout revokes the refresh session.

Frontend logout orchestration is implemented as part of
the authentication lifecycle.

A failed logout request must not be reported as confirmed
server-side session revocation.

Verify local state clearing, server revocation and cross-tab
synchronization during integration testing.

## CSRF and CORS

Refresh and logout use credentialed HTTP requests.

The backend expects the X-CSRF-Intent header and validates
trusted request origins.

Before deployment, verify:

- Exact CSRF header value.
- Explicit trusted frontend origins.
- Credentialed CORS configuration.
- Cookie attributes.
- HTTPS configuration.
- Rejection of unauthorized cross-origin requests.

## Logout and session restoration

AuthFacade coordinates frontend authentication operations,
including login, logout and startup session restoration.

The application initializer restores sessions before normal
application startup.

The authenticated application layout delegates logout to
AuthFacade and prevents duplicate logout requests.

Protected content is removed when local authentication is lost.

Expired sessions and cross-tab logout redirect the user to
the login page.

If server-side logout fails, the frontend distinguishes local
session clearance from confirmed server-side revocation.

The login page displays a warning when server-side logout
cannot be confirmed.

Session lifecycle, cross-tab coordination and logout failure
scenarios must be included in browser integration testing.

## Authentication UI

Login and registration use reactive forms and AuthFacade. Login validates return URLs before navigating. Registration validates email, password length and confirmation, then presents a success state with a link to login. Both forms prevent duplicate submission while busy. The protected layout handles session loss and logout navigation; a failed logout produces a dismissible warning rather than claiming server revocation. Browser verification is pending.

## Outstanding security work

- [x] Centralized authentication lifecycle.
- [x] Authentication race protection.
- [x] Startup session restoration.
- [x] Cross-tab session coordination.
- [x] Authentication request timeouts.
- [ ] Browser concurrency testing.
- [ ] Account-switch and stale-request testing.
- [ ] Network interruption and logout failure testing.
- [ ] Cookie and CORS integration verification.
- [ ] Production HTTPS configuration.
- [ ] Sensitive information and logging review.

## References

- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html)