
# Authentication and Session Lifecycle

**Last updated:** December 9, 2026

**Target release:** v1.0.0

**Status:** Backend authentication and Angular authentication
lifecycle management are implemented. Final security regression,
browser concurrency and production deployment verification
remain pending.

## Overview

Auth Practice uses short-lived JWT access tokens,
database-backed authentication sessions and refresh token
rotation.

The FastAPI backend is responsible for:

- Credential validation.
- Password hashing.
- Token generation and validation.
- Authentication session management.
- Session expiration and revocation.
- Refresh token reuse detection.
- Server-side authorization.
- CSRF protection.
- Authentication rate limiting.

The Angular frontend is responsible for:

- Authentication forms.
- In-memory authentication state.
- Authenticated API requests.
- Coordinated access token refresh.
- Startup session restoration.
- Authentication lifecycle coordination.
- Cross-tab session coordination.
- Protected navigation.
- Contextual authentication error handling.

The backend remains the authoritative authentication
and authorization boundary.

## Security Design Principles

- Secure by design.
- Defense in depth.
- Least privilege.
- Short-lived access credentials.
- Explicit session validation.
- Refresh token rotation.
- Secure credential storage.
- Restricted automatic request retries.
- Server-side authorization enforcement.
- No persistent browser storage of authentication tokens.
- No unsupported security compliance claims.

## Authentication Configuration

Backend authentication settings are defined in:

```text
backend/app/core/config.py
```

### Default Configuration

| Setting | Default |
|---|---|
| JWT algorithm | HS256 |
| JWT issuer | auth-practice |
| JWT audience | auth-practice-api |
| Access token lifetime | 15 minutes |
| Refresh session lifetime | 7 days |
| Minimum signing key length | 32 characters |
| DEBUG | false |

The token implementation explicitly uses HS256 for
access token signing and validation.

The configured JWT_ALGORITHM setting does not currently
select an alternative algorithm dynamically.

Actual deployment values may differ from application
defaults and must be verified before release.

JWT signing keys must be generated securely and supplied
through environment configuration.

The minimum configured key length is a validation
requirement, not proof of adequate key entropy.

## User Registration

Endpoint:

```http
POST /api/v1/auth/register
```

Registration responsibilities include:

- Email validation.
- Email normalization.
- Password validation.
- Duplicate email detection.
- Argon2id password hashing.
- Default USER role assignment.
- Transactional database persistence.
- Rate limiting.

User registration and default role assignment are
committed within the same database transaction.

Plaintext passwords are not stored in the database.

Registration returns a UserResponse rather than issuing
an authenticated session.

The Angular registration page directs the user to sign
in after successful account creation.

## Password Security

Password hashing is implemented in:

```text
backend/app/core/security.py
```

The backend uses the recommended password hashing
configuration provided by pwdlib.

The current implementation uses Argon2id.

Password verification compares the submitted password
against the stored password hash.

Passwords and password hashes must not be exposed in:

- Public API responses.
- Administration API responses.
- Application logs.
- Debug messages.
- Documentation examples.

Password hashing parameters and dependency versions
must be reviewed during final security verification.

## Login Workflow

Endpoint:

```http
POST /api/v1/auth/login
```

A successful login:

1. Retrieves the account using its normalized email.
2. Verifies that the account exists and is active.
3. Verifies the submitted password.
4. Generates a new authentication session identifier.
5. Generates a random refresh secret.
6. Stores the refresh secret hash in PostgreSQL.
7. Creates a short-lived JWT access token.
8. Returns the access token and sets the refresh cookie.

### Login Sequence

```mermaid
sequenceDiagram
    participant A as Angular
    participant F as FastAPI
    participant D as PostgreSQL

    A->>F: POST /api/v1/auth/login
    F->>D: Retrieve and validate account
    F->>D: Create refresh session
    F-->>A: Access token and HttpOnly cookie

    par Load user
        A->>F: GET /api/v1/auth/me
        F-->>A: User information
    and Load roles
        A->>F: GET /api/v1/users/me/roles
        F-->>A: Assigned roles
    end

    A->>A: Validate and initialize AuthStore
```

The frontend retrieves user information and roles
concurrently using RxJS forkJoin.

Before establishing authenticated state, AuthFacade
verifies that:

- The authentication operation is still current.
- An access token exists.
- The returned user is active.
- The returned user ID matches the roles response.

Invalid login credentials return HTTP 401.

Successful login responses include:

```http
Cache-Control: no-store
```

## Access Tokens

Access tokens are JSON Web Tokens signed using HS256.

Implementation:

```text
backend/app/core/tokens.py
```

### JWT Claims

| Claim | Responsibility |
|---|---|
| sub | Authenticated user identifier |
| sid | Authentication session identifier |
| type | Token type, access |
| iss | Token issuer |
| aud | Intended token audience |
| iat | Issuance timestamp |
| nbf | Not-before timestamp |
| exp | Expiration timestamp |
| jti | Unique token identifier |

The token decoder requires these claims and validates
the configured issuer, audience and signing algorithm.

The decoded token must have the expected access
token type.

JWTs are signed rather than encrypted.

Sensitive information must not be added to the
token payload.

### Protected API Requests

Angular attaches the access token using:

```http
Authorization: Bearer <access_token>
```

Access tokens are held in Angular memory through AuthStore.

Access tokens are not intentionally persisted in
localStorage or sessionStorage.

## Database-Backed Session Validation

Authentication is not implemented as a completely
stateless JWT system.

The backend authentication dependency is defined in:

```text
backend/app/api/dependencies.py
```

For protected requests, the backend verifies:

1. Bearer credentials are present.
2. The JWT signature and required claims are valid.
3. User and session identifiers are valid UUIDs.
4. The corresponding refresh session exists.
5. The session belongs to the token's user.
6. The session is not revoked.
7. The session has not expired.
8. The user account exists.
9. The user account is active.

Invalid authentication returns HTTP 401.

```mermaid
flowchart TD
    Request["Protected Request"] --> Token{"Valid JWT?"}
    Token -->|No| Reject["401 Unauthorized"]
    Token -->|Yes| Session{"Valid Session?"}
    Session -->|No| Reject
    Session -->|Yes| User{"Active User?"}
    User -->|No| Reject
    User -->|Yes| Access["Authenticated Request"]
```

Database-backed session validation allows session
revocation to invalidate subsequent protected requests
before an issued access token reaches its expiration.

Role-protected endpoints additionally enforce
server-side authorization.

See [Authorization](authorization.md).

## Refresh Tokens

Refresh tokens are opaque credentials rather than JWTs.

Their logical format is:

```text
session_id.secret
```

The secret is generated using:

```python
secrets.token_urlsafe(48)
```

Only the SHA-256 hash of the secret is persisted.

Token verification uses constant-time hash comparison.

Refresh tokens are associated with records in:

```text
refresh_sessions
```

Consumed refresh secret hashes are stored in:

```text
refresh_token_history
```

See [Database Design](../database/database-design.md)
for the physical schema.

## Token Storage

| Credential | Location | Purpose |
|---|---|---|
| Access token | Angular memory | Bearer authentication |
| Refresh token | HttpOnly browser cookie | Renew authenticated session |
| Refresh secret hash | PostgreSQL refresh_sessions | Verify current refresh credential |
| Consumed secret hash | PostgreSQL refresh_token_history | Detect token reuse |
| Password hash | PostgreSQL users | Verify account credentials |
| JWT signing key | Environment-based configuration | Sign and validate access tokens |

Raw refresh secrets and plaintext passwords must not
be persisted in the database.

Authentication tokens must not be stored in localStorage,
sessionStorage or cross-tab communication messages.

Non-sensitive UI preferences and session revision
identifiers may be stored separately.

## Refresh Cookie Configuration

Implementation:

```text
backend/app/core/cookies.py
```

### Current Cookie Attributes

| Attribute | Implemented value |
|---|---|
| Name | refresh_token |
| HttpOnly | true |
| Secure | not settings.DEBUG |
| SameSite | lax |
| Path | /api/v1/auth |
| Max-Age | REFRESH_TOKEN_DAYS converted to seconds |
| Domain | Not explicitly configured; host-only cookie |

With the default refresh lifetime, Max-Age is
604800 seconds, equivalent to seven days.

When DEBUG is false, the cookie is configured with
the Secure attribute.

Production deployments must use HTTPS and keep
DEBUG disabled.

HttpOnly prevents normal JavaScript access to the
refresh cookie but does not eliminate every consequence
of cross-site scripting.

Cookie attributes must be verified through actual
browser responses before production deployment.

### Cookie Lifetime and Session Expiration

Successful refresh rotation sets a replacement cookie
using the configured Max-Age.

The underlying database session expiration remains fixed
at the expiration originally assigned during login.

Consequently, the browser cookie can remain present
after its corresponding backend session expires.

The database session expiration remains authoritative.

The frontend must handle expired-session rejection
without granting authenticated access.

## Refresh Token Rotation

Endpoint:

```http
POST /api/v1/auth/refresh
```

Refresh requires:

- An available refresh cookie.
- Successful CSRF validation.
- A valid, non-revoked database session.
- The current valid refresh secret.
- An active user account.

### Rotation Workflow

1. Parse the refresh token.
2. Identify the corresponding session.
3. Acquire a PostgreSQL row-level session lock.
4. Validate the supplied refresh secret.
5. Check for refresh token replay when necessary.
6. Verify session expiration.
7. Verify the user's account status.
8. Store the consumed refresh secret hash.
9. Generate a replacement refresh secret.
10. Update the current session token hash.
11. Commit both database changes atomically.
12. Issue a new access token and replacement cookie.

```mermaid
sequenceDiagram
    participant A as Angular
    participant F as FastAPI
    participant D as PostgreSQL

    A->>F: POST /api/v1/auth/refresh
    F->>D: Lock refresh session
    F->>D: Validate session and secret
    F->>D: Insert consumed token hash
    F->>D: Replace current token hash
    F->>D: Commit transaction
    F-->>A: New access token and rotated cookie
```

Successful refresh responses include:

```http
Cache-Control: no-store
```

Invalid refresh sessions return HTTP 401 and clear
the refresh cookie.

## Refresh Token Reuse Detection

Previously consumed refresh secret hashes remain
associated with their original authentication session.

When a presented secret does not match the current
session hash, the backend checks the token history.

### Reuse Detection Behavior

| Condition | Result |
|---|---|
| Current valid secret | Successful rotation |
| Known consumed secret | Revoke affected session |
| Unknown incorrect secret | Reject without revocation |
| Revoked session | Reject |
| Expired session with valid secret | Revoke and reject |
| Inactive user with valid secret | Revoke and reject |

```mermaid
flowchart TD
    Token["Presented Refresh Secret"] --> Current{"Matches Current Hash?"}
    Current -->|Yes| Validate["Validate Session and User"]
    Validate --> Rotate["Rotate Token"]
    Current -->|No| History{"Known Consumed Hash?"}
    History -->|Yes| Revoke["Revoke Affected Session"]
    History -->|No| Reject["Reject Without Revocation"]
    Revoke --> Invalid["401 Unauthorized"]
    Reject --> Invalid
```

An arbitrary incorrect secret does not provide
sufficient evidence of valid token reuse.

This prevents an attacker from revoking a legitimate
session merely by presenting an incorrect secret with
a known session identifier.

## Concurrent Refresh Handling

The backend uses PostgreSQL SELECT FOR UPDATE to
serialize session rotation operations.

This prevents concurrent refresh requests from
independently replacing the same session token hash.

However, a second request presenting the already
consumed valid secret may trigger replay detection
and revoke the session.

This is intentional reuse-detection behavior.

The Angular frontend coordinates refresh operations
to reduce unintended replay caused by legitimate
concurrent browser requests.

Backend concurrency tests were included in the previously
reported test baseline.

Actual multi-tab browser concurrency requires
additional verification.

## Angular Authentication Architecture

The authentication implementation is located under:

```text
frontend/src/app/core/
```

### Main Components

| Component | Responsibility |
|---|---|
| AuthService | Authentication HTTP requests |
| AuthStore | Reactive authentication state |
| AuthFacade | Authentication workflow orchestration |
| AuthLifecycleService | Operation coordination and generation tracking |
| TokenRefreshService | Shared and coordinated refresh requests |
| AuthTabService | Cross-tab session synchronization |
| AuthInterceptor | Bearer token attachment |
| RefreshInterceptor | Restricted automatic token refresh and retry |
| Auth guard | Protected route navigation |
| Guest guard | Guest-only navigation |
| Role guard | Role-protected navigation |

See [Frontend Architecture](../architecture/frontend-architecture.md)
for component responsibilities and directory structure.

## Angular Authentication State

AuthStore maintains:

- Access token.
- Current user.
- Assigned roles.
- Authentication status.

Authentication state is exposed using Angular Signals
and computed selectors.

The user is considered authenticated only when:

- Authentication status is authenticated.
- An access token exists.
- Current user information exists.

Backend role names are normalized to lowercase when
initializing or updating the authentication store.

The frontend uses the normalized admin role to
derive administrator presentation state.

Frontend state is never authoritative for backend
authorization decisions.

## Automatic Access Token Refresh

The Angular refresh interceptor handles HTTP 401
responses only for explicitly supported protected
GET requests.

### Supported Endpoints

```text
GET /api/v1/auth/me
GET /api/v1/users/me/roles
GET /api/v1/admin/users
GET /api/v1/admin/stats
```

### Refresh Sequence

```mermaid
sequenceDiagram
    participant A as Angular
    participant F as FastAPI

    A->>F: Protected GET with access token
    F-->>A: HTTP 401
    A->>A: Validate current session generation
    A->>F: POST /api/v1/auth/refresh
    F-->>A: New access token and cookie
    A->>A: Update token if session remains current
    A->>F: Retry original GET once
    F-->>A: Protected response
```

Implemented mechanisms include:

- Shared in-flight refresh requests within a tab.
- Cross-tab exclusive refresh coordination.
- Handling late HTTP 401 responses.
- Reuse of an access token refreshed by another request.
- Authentication generation validation.
- Session revision validation.
- Access token updates.
- Restricted request retries.
- Authentication failure handling.
- Request timeouts.

HTTP 403 responses do not initiate token refresh.

Public authentication endpoints are excluded from
automatic refresh retry behavior.

Mutation requests are not automatically replayed
by the current refresh interceptor.

Refresh failures can invalidate and clear local
authentication state.

The original request must not be retried using
credentials from an unrelated or newer session.

## Authentication Lifecycle Coordination

AuthFacade and AuthLifecycleService coordinate
authentication operations.

Lifecycle coordination covers:

- Login.
- Logout.
- Session restoration.
- Access token refresh.
- Account changes.
- Pending authentication requests.

Authentication generations identify the currently
valid lifecycle operation.

Generation checks are used to reject outdated
authentication responses.

Login and logout invalidate the previous local
authentication generation before starting a new
operation.

The facade waits for an existing refresh request
before proceeding with login or logout.

The implementation also uses cross-tab locking
to coordinate cookie-changing operations.

These mechanisms are intended to prevent:

- Stale access tokens replacing newer credentials.
- An outdated user response restoring an old identity.
- Concurrent refresh requests causing avoidable replay.
- Older requests being retried under a different user.
- Conflicting login and logout operations.

The implementation must still be verified under
actual browser concurrency and network interruption.

## Startup Session Restoration

Angular registers application initialization in:

```text
frontend/src/app/app.config.ts
```

The initializer invokes:

```typescript
provideAppInitializer(() =>
  inject(AuthFacade).initialize()
)
```

### Restoration Workflow

1. Application initialization begins.
2. AuthFacade checks initialization state.
3. The refresh service attempts session recovery.
4. A valid refresh cookie produces a new access token.
5. User information and assigned roles are retrieved.
6. Authentication state is validated.
7. AuthStore is populated.
8. Application initialization completes.

```mermaid
flowchart TD
    Startup["Angular Startup"] --> Refresh["Attempt Session Refresh"]
    Refresh --> Valid{"Refresh Successful?"}
    Valid -->|No| Anonymous["Clear State and Continue as Anonymous"]
    Valid -->|Yes| Load["Load User and Roles"]
    Load --> Check{"Valid Account and Session?"}
    Check -->|No| Anonymous
    Check -->|Yes| Authenticated["Initialize Authenticated State"]
```

Initialization failures are handled without granting
authenticated access.

Route guards wait for authentication readiness
before deciding whether protected navigation is allowed.

## Cross-Tab Session Coordination

Implementation:

```text
frontend/src/app/core/services/auth-tab.ts
```

Browser tabs share the refresh cookie but maintain
separate in-memory access tokens.

AuthTabService coordinates authentication operations
using browser-supported synchronization mechanisms.

### Coordination Mechanisms

| Mechanism | Responsibility |
|---|---|
| Web Locks API | Exclusive authentication operations |
| BroadcastChannel | Notify other tabs of session changes |
| Storage events | Detect changes to shared session revision |
| localStorage revision | Track the current browser session generation |
| Lifecycle generation | Invalidate outdated local operations |

### Browser Identifiers

```text
Web Lock:
auth-practice-session-lock

Broadcast channel:
auth-practice-session

Storage key:
auth-practice-session-revision
```

The stored revision is a generated identifier.

It does not contain:

- Access tokens.
- Refresh secrets.
- Passwords.
- User profile information.
- Authorization credentials.

Login and logout publish session revision changes.

Other tabs detect the changed revision, invalidate
their local lifecycle generation and clear their
authentication state.

The implementation does not broadcast access tokens
between tabs.

### Browser Support Limitations

Exclusive cross-tab operations require the Web Locks API.

The implementation rejects exclusive operations when
the required browser capability is unavailable.

Waiting for the cross-tab lock has a 30-second
acquisition timeout.

The timeout is cleared once the lock is acquired.

The application also relies on browser storage access
and secure-context-compatible browser APIs.

The following cases require browser verification:

- Unsupported Web Locks API.
- Restricted localStorage access.
- Missing BroadcastChannel support.
- Multiple tabs refreshing simultaneously.
- Suspended or background browser tabs.
- Session changes during lock acquisition.
- Network interruption while holding a lock.

## Logout

Endpoint:

```http
POST /api/v1/auth/logout
```

Logout requires CSRF validation.

The refresh cookie is optional.

### Backend Logout Behavior

When a valid current refresh token is supplied:

1. Parse the refresh token.
2. Retrieve and lock the associated session.
3. Verify the refresh secret.
4. Mark the session as revoked.
5. Commit the database transaction.
6. Clear the browser refresh cookie.

Missing, malformed or incorrect refresh credentials
do not revoke unrelated sessions.

The endpoint can return a successful logout response
even when there is no valid session to revoke.

A successful HTTP response therefore does not by
itself prove that every previously issued session
was revoked.

### Frontend Logout Behavior

AppLayout delegates logout to AuthFacade.

The frontend:

- Prevents duplicate logout operations.
- Invalidates the previous authentication generation.
- Clears local authentication state.
- Waits for an active refresh operation.
- Acquires the cross-tab authentication lock.
- Publishes a session revision change.
- Sends the logout request.
- Completes navigation to the login page.

Protected application content is removed when
local authentication state is lost.

### Logout Failure Handling

If the backend logout request fails, local
authentication state is cleared.

The frontend must not report the failed request
as confirmed server-side session revocation.

The login page displays a dismissible warning
when server-side logout cannot be confirmed.

An unavailable backend may prevent refresh cookie
clearance and session revocation.

The browser may therefore still possess a valid
refresh cookie after a failed logout.

Reload and subsequent session restoration behavior
must be specifically tested in this scenario.

### Logout Scope

Logout revokes the session associated with the
presented valid refresh token.

The current implementation does not revoke all
sessions belonging to the user.

Global logout and active session management are
outside the current v1 scope.

## Account Switching

A new successful login creates a new database session.

Frontend authentication state and cross-tab revision
are updated during login.

Other tabs clear outdated authentication state when
they detect the new revision.

The backend login operation does not automatically
revoke every previously issued session.

Account switching in the browser must therefore
not be interpreted as global server-side logout.

Integration tests must verify that outdated requests
cannot be retried or applied under a different identity.

## CSRF Protection

Implementation:

```text
backend/app/api/csrf.py
```

The refresh and logout endpoints explicitly apply
the require_csrf dependency.

### Required Header

```http
X-CSRF-Intent: 1
```

The backend verifies the exact header value.

### Request Validation

The CSRF dependency rejects requests when:

- The required header is missing or incorrect.
- Sec-Fetch-Site indicates a cross-site request.
- The supplied Origin is not trusted.
- Origin is missing and Referer cannot provide
  a valid trusted origin.

When Origin is absent, the backend derives an
origin from a valid HTTP or HTTPS Referer.

Requests that fail validation return HTTP 403.

### Current CSRF Scope

| Endpoint | Explicit require_csrf dependency |
|---|---|
| POST /auth/register | No |
| POST /auth/login | No |
| POST /auth/refresh | Yes |
| POST /auth/logout | Yes |

Login and registration use JSON request contracts
and their configured rate limiters.

The login endpoint sets a refresh cookie but does not
currently apply the explicit require_csrf dependency.

Login CSRF and session-confusion scenarios must be
reviewed before production release.

JSON request handling and CORS restrictions should
not be treated as proof that login CSRF risk has
been fully addressed.

## CORS Configuration

Implementation:

```text
backend/app/main.py
```

Default trusted development origins:

```text
http://localhost:4200
http://localhost:8000
```

Current configuration:

| Property | Value |
|---|---|
| Allowed origins | CSRF_ALLOWED_ORIGINS |
| Allow credentials | true |
| Allowed methods | GET, POST |
| Allowed headers | Authorization, Content-Type, X-CSRF-Intent |

The frontend sends credentialed requests where
refresh cookie handling is required.

Production must use explicit trusted origins
appropriate to the deployed environment.

CORS is not a substitute for authentication,
authorization or CSRF validation.

## Authentication Rate Limiting

Implementation:

```text
backend/app/core/rate_limit.py
```

Redis-backed rate limiting is applied to login
and registration requests.

### Current Limits

| Endpoint | Limit | Window |
|---|---|---|
| Login | 10 requests per client IP | 60 seconds |
| Registration | 5 requests per client IP | 3600 seconds |

The implementation uses Redis atomic increment
and expiration through a Lua script.

The rate-limit window begins when its counter
is first created.

### Rate-Limit Responses

When the request limit is exceeded:

```http
HTTP 429 Too Many Requests
```

The response includes a Retry-After header.

### Redis Failure Behavior

When Redis operations fail, authentication
rate-limit dependencies return HTTP 503.

The backend does not silently bypass rate limiting.

### Client Identification

The rate limiter uses the immediate request peer
address.

It does not directly trust a client-supplied
X-Forwarded-For header.

Trusted reverse-proxy configuration must be
reviewed before production deployment.

Otherwise, multiple users may share a proxy
address and the same rate-limit counter.

The current implementation does not apply
account-specific or distributed abuse controls.

Refresh and logout do not currently have
dedicated Redis-backed rate-limit dependencies.

These limitations require review as part of
production security testing.

## Authentication UI

### Login

The Angular login page provides:

- Reactive email and password fields.
- Validation feedback.
- Duplicate submission prevention.
- Loading state.
- Contextual authentication errors.
- Safe internal return URL handling.
- Navigation after successful authentication.

The page delegates authentication operations
to AuthFacade.

### Registration

The Angular registration page provides:

- Reactive registration fields.
- Email validation.
- Password length validation.
- Password confirmation validation.
- Duplicate submission prevention.
- Contextual API errors.
- Registration success presentation.
- Navigation to login.

The configured registration password length
is 8–128 characters.

Backend request validation remains authoritative.

### Session Loss

Protected application content depends on valid
frontend authentication state.

Session expiration, refresh failure or cross-tab
session changes can clear local state.

The application layout coordinates navigation
away from protected content when authentication
is lost.

## Security Limitations and Review Items

Implemented security mechanisms do not imply that
every authentication attack has been addressed.

Known limitations and review items include:

- Final browser concurrency verification is pending.
- Cross-tab locking requires compatible browser APIs.
- Login CSRF protection requires additional review.
- Failed logout can leave the server session valid.
- Login does not automatically revoke previous sessions.
- Refresh cookies may outlive database session expiration.
- Rate limiting currently operates primarily by peer IP.
- Refresh and logout have no dedicated rate-limit dependency.
- Redis rate-limit counters are lost after Redis restart.
- Session and replay history cleanup are not automated.
- Production HTTPS configuration remains pending.
- Production cookie and CORS verification remain pending.
- Signing key rotation procedures are not documented.
- Authentication dependency review remains pending.

The final security review must determine which findings
are release-blocking and which can be documented for
future versions.

## Security Acceptance Testing

### Backend Verification

- [ ] Verify valid and invalid registration.
- [ ] Verify duplicate email handling.
- [ ] Verify password hash storage.
- [ ] Verify valid and invalid login.
- [ ] Verify inactive account rejection.
- [ ] Verify JWT signature validation.
- [ ] Verify required JWT claim validation.
- [ ] Verify JWT issuer and audience validation.
- [ ] Verify token expiration handling.
- [ ] Verify database session ownership validation.
- [ ] Verify revoked session rejection.
- [ ] Verify expired session rejection.
- [ ] Verify successful refresh rotation.
- [ ] Verify consumed-token replay detection.
- [ ] Verify unknown incorrect refresh secret handling.
- [ ] Verify concurrent refresh behavior.
- [ ] Verify valid session logout.
- [ ] Verify missing and malformed logout credentials.
- [ ] Verify CSRF header and origin rejection.
- [ ] Verify login and registration rate limiting.
- [ ] Verify Redis failure handling.
- [ ] Verify final backend regression baseline.

### Frontend Integration Verification

- [ ] Verify login and registration flows.
- [ ] Verify authentication startup initialization.
- [ ] Verify session restoration after reload.
- [ ] Verify expired refresh cookie handling.
- [ ] Verify revoked refresh session handling.
- [ ] Verify concurrent protected GET requests.
- [ ] Verify shared in-flight refresh requests.
- [ ] Verify late HTTP 401 handling.
- [ ] Verify retry occurs at most once.
- [ ] Verify HTTP 403 does not trigger refresh.
- [ ] Verify unrelated requests are not automatically retried.
- [ ] Verify account switching and stale requests.
- [ ] Verify logout during an active refresh.
- [ ] Verify simultaneous authentication operations.
- [ ] Verify multi-tab session coordination.
- [ ] Verify cross-tab logout synchronization.
- [ ] Verify unsupported browser locking behavior.
- [ ] Verify network interruption handling.
- [ ] Verify logout failure warning.
- [ ] Verify reload behavior after failed logout.
- [ ] Verify authentication tokens are absent from persistent storage.
- [ ] Verify sensitive data is absent from browser logs.

### Deployment Verification

- [ ] Verify production HTTPS.
- [ ] Verify DEBUG is disabled.
- [ ] Verify Secure refresh cookies.
- [ ] Verify HttpOnly refresh cookies.
- [ ] Verify SameSite configuration.
- [ ] Verify cookie Path and expiration behavior.
- [ ] Verify explicit trusted origins.
- [ ] Verify credentialed CORS configuration.
- [ ] Verify reverse-proxy client identification.
- [ ] Verify authentication secrets are protected.
- [ ] Verify production dependencies.
- [ ] Document remaining security risks.

See [Security Testing](security-testing.md) for the
consolidated project verification plan.

## Implementation Status

### Completed Implementation

- [x] User registration.
- [x] Default USER role assignment.
- [x] Argon2id password hashing.
- [x] JWT access token issuance.
- [x] JWT claim validation.
- [x] Database-backed session validation.
- [x] HttpOnly refresh cookies.
- [x] Refresh token hash storage.
- [x] Fixed database session expiration.
- [x] Refresh token rotation.
- [x] Consumed-token history.
- [x] Refresh token reuse detection.
- [x] Row-level session locking.
- [x] Session revocation.
- [x] CSRF checks on refresh and logout.
- [x] Credentialed CORS configuration.
- [x] Redis-backed login rate limiting.
- [x] Redis-backed registration rate limiting.
- [x] Centralized Angular authentication state.
- [x] Authentication lifecycle coordination.
- [x] Authentication race protection.
- [x] Restricted automatic request retries.
- [x] Shared refresh requests.
- [x] Startup session restoration.
- [x] Cross-tab session coordination.
- [x] Protected route navigation.
- [x] Login and registration UI.
- [x] Logout failure notification.

### Pending Verification

- [ ] Final backend regression testing.
- [ ] Final frontend automated testing.
- [ ] Browser security acceptance testing.
- [ ] Authentication concurrency verification.
- [ ] Production cookie and CORS verification.
- [ ] Production deployment verification.
- [ ] Resolution of release-blocking security findings.

## Security Standards and References

The project uses OWASP recommendations as security
design and verification references.

Relevant references include:

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [RFC 7519 — JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519.html)
- [RFC 9700 — OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700.html)

RFC 9700 is used as a reference for token security
and replay mitigation principles.

Auth Practice implements a custom authentication API,
not a complete OAuth 2.0 authorization server.

Passing automated tests does not establish formal
OWASP compliance or constitute an independent
security audit.

## Related Documentation

- [Authorization](authorization.md)
- [Security Testing](security-testing.md)
- [Backend Architecture](../architecture/backend-architecture.md)
- [Frontend Architecture](../architecture/frontend-architecture.md)
- [Database Design](../database/database-design.md)
- [Project Roadmap](../../TODO.md)
