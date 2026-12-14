
# Authentication and Session Lifecycle

**Last updated:** December 13, 2026

**API version:** 0.1.0

**Target application release:** v1.0.0

**Status:** Authentication and session-management features
are implemented.

Backend authentication corrections were completed
through PR #14.

Frontend automated verification was completed
through PR #15.

The latest reported verification baseline contains
33 passing backend tests and 522 passing frontend tests.

Full-stack browser integration, final security acceptance
testing and production deployment verification remain pending.

## 1. Overview

Auth Practice implements a custom authentication and
session-management architecture using FastAPI, Angular,
PostgreSQL and Redis.

The authentication architecture supports:

- User registration.
- Email and password authentication.
- Argon2id password hashing.
- Login timing mitigation.
- Short-lived JWT access tokens.
- Database-backed session validation.
- HttpOnly refresh token cookies.
- Refresh token rotation.
- Refresh token reuse detection.
- Concurrent refresh coordination.
- Session expiration and revocation.
- Logout.
- Role-based authorization.
- Automatic access token refresh.
- Startup session restoration.
- Cross-tab session coordination.
- Authentication lifecycle race protection.

PostgreSQL maintains authoritative authentication
and authorization state.

Redis supports temporary rate-limit enforcement.

Angular manages frontend authentication state,
session-related user interaction and protected navigation.

## 2. Security Design Principles

- Secure-by-design development.
- Defense in depth.
- Least-privilege access control.
- Server-side authentication and authorization.
- Restricted authentication credential exposure.
- Strong password hashing.
- Short-lived access tokens.
- Database-backed session validation.
- Refresh token rotation.
- Refresh token replay detection.
- Transactional session operations.
- Authentication lifecycle coordination.
- Explicit trusted-origin configuration.
- Automated security regression testing.
- Documented security limitations.

Frontend authentication state does not independently
grant access to protected backend resources.

## 3. Authentication Configuration

Backend authentication settings are defined in:

```text
backend/app/core/config.py
```

### 3.1 Default Configuration

| Setting | Default |
|---|---|
| JWT algorithm | HS256 |
| JWT issuer | auth-practice |
| JWT audience | auth-practice-api |
| Access token lifetime | 15 minutes |
| Refresh session lifetime | 7 days |
| Minimum JWT signing key length | 32 characters |
| DEBUG | false |

The token implementation explicitly uses HS256 for
access token signing and validation.

The algorithm is fixed in code and cannot be changed through environment variables.

Actual deployment settings may differ from these
defaults.

Production configuration must be reviewed before release.

### 3.2 Secret Configuration

JWT signing keys must be generated securely and supplied
through environment configuration.

The minimum configured signing key length is a validation
requirement. It does not independently establish sufficient
key entropy.

Database credentials, signing keys and authentication
secrets must remain outside tracked source code.

## 4. Authentication Architecture

```mermaid
flowchart TD
    Browser["Angular application"] --> API["FastAPI authentication API"]

    API --> Service["Authentication services"]
    Service --> Security["Password and token utilities"]
    Service --> Database[("PostgreSQL")]

    API --> Limits["Rate limiting"]
    Limits --> Redis[("Redis")]

    Database --> Accounts["Users and roles"]
    Database --> Sessions["Refresh sessions"]
    Database --> History["Consumed token history"]
```

Authentication operations are delegated to backend
services.

The backend validates credentials, manages persistent
sessions and issues authentication tokens.

The frontend maintains access tokens in memory and
coordinates browser-based authentication operations.

## 5. User Registration

Endpoint:

```http
POST /api/v1/auth/register
```

Backend implementation:

```text
backend/app/services/auth_service.py
```

Registration responsibilities include:

- Request validation.
- Email validation.
- Email normalization.
- Password length validation.
- Duplicate email detection.
- Argon2id password hashing.
- Default USER role assignment.
- Transactional database persistence.
- Redis-backed rate limiting.

User creation and default role assignment are committed
within the same database transaction.

Plaintext passwords are never intentionally persisted
in the database.

Registration returns a UserResponse.

Registration does not automatically issue an authenticated
session.

The Angular registration page displays a successful
registration state and provides navigation to login.

### 5.1 Registration Scope

The current registration workflow does not include:

- Email verification.
- Multi-factor authentication.
- Password recovery.
- Self-selected administrative roles.

These features remain outside the current v1 scope.

## 6. Password Security

Implementation:

```text
backend/app/core/security.py
```

Password hashing uses the recommended password hashing
configuration provided by pwdlib.

The current implementation uses Argon2id.

Password verification compares the submitted password
against its corresponding stored password hash.

### 6.1 Password Handling Requirements

Passwords and password hashes must not be exposed in:

- Public API responses.
- Administration API responses.
- Application logs.
- Debug messages.
- Documentation examples.
- Browser persistent storage.

Password hashing parameters and dependency versions
require review during final security verification.

### 6.2 Password Validation

Registration accepts 15–128 Unicode code points. Existing credentials remain valid.
The minimum follows [NIST SP 800-63B-4 §3.1.1.2](https://pages.nist.gov/800-63-4/sp800-63b.html#passwordver).
The local blocklist checks whole values and a few predictable sequences.
Case folding and trimming apply only to the comparison. The hash uses the original input.
This list has limited coverage and does not check a breach database.
Validation responses omit input and context fields.

On successful active-account login, pwdlib checks the stored Argon2 parameters.
An upgrade and session creation commit together. If the original hash or active
status changes before the update, the transaction rolls back and login fails.

The frontend provides password confirmation validation
and password length feedback.

Password length feedback is a user-interface indicator.

It does not establish actual password strength or
resistance to password guessing.

## 7. Login Workflow

Endpoint:

```http
POST /api/v1/auth/login
```

Backend service:

```text
backend/app/services/session_service.py
```

Login is protected by a Redis-backed rate limiter.

### 7.1 Successful Login

Successful authentication requires:

- An existing user account.
- An active user account.
- A valid password.

The service creates a new authentication session and
returns:

- A short-lived JWT access token.
- Access token expiration information.
- Bearer token type.
- A browser-managed refresh token cookie.

Example access token response structure:

```json
{
  "access_token": "<access_token>",
  "token_type": "bearer",
  "expires_in": 900
}
```

The refresh token is delivered through an HttpOnly cookie.

Successful login responses include:

```http
Cache-Control: no-store
```

### 7.2 Login Sequence

```mermaid
sequenceDiagram
    participant UI as Angular
    participant API as FastAPI
    participant DB as PostgreSQL

    UI->>API: Login request
    API->>DB: Find normalized email
    DB-->>API: Account information
    API->>API: Verify password and account state

    alt Valid credentials
        API->>DB: Create refresh session
        DB-->>API: Commit session
        API-->>UI: Access token + refresh cookie
        UI->>API: Retrieve user and roles
        API-->>UI: User and role information
    else Invalid credentials
        API-->>UI: Generic HTTP 401
    end
```

## 8. Login Timing Protection

Implemented on December 12, 2026.

Merged through PR #14.

Implementation:

```text
backend/app/services/session_service.py
```

### 8.1 Previous Behavior

The previous implementation skipped password verification
when an account was missing or inactive.

Password hashing verification requires computational work.

Skipping that work created a potential timing-based
account enumeration issue.

### 8.2 Current Implementation

The session service generates a dummy password hash
once per application process:

```python
_DUMMY_PASSWORD_HASH = hash_password(
    secrets.token_urlsafe(32)
)
```

The credential verification workflow selects either
the stored user password hash or the dummy hash.

```python
password_hash = (
    user.password_hash
    if user is not None
    else _DUMMY_PASSWORD_HASH
)

password_valid = verify_password(
    password,
    password_hash,
)

if (
    user is None
    or not user.is_active
    or not password_valid
):
    raise InvalidCredentialsError()
```

Each login attempt reaching this credential verification
service performs one password verification.

The dummy hash is maintained in application memory.

It does not require a dedicated database account
or additional database table.

### 8.3 Rejection Behavior

| Login scenario | Password verification | Result |
|---|---|---|
| Unknown account | Dummy hash | HTTP 401 |
| Inactive account | Stored password hash | HTTP 401 |
| Incorrect password | Stored password hash | HTTP 401 |
| Valid active account | Stored password hash | Authenticated session |

Rejected authentication attempts return:

```json
{
  "detail": "Invalid email or password"
}
```

Rejected credentials:

- Perform one password verification.
- Return a generic invalid-credential response.
- Issue no refresh cookie.
- Create no authentication session.

### 8.4 Automated Verification

Test file:

```text
backend/tests/test_login_rejection.py
```

Three regression cases cover:

| Scenario | Expected verification |
|---|---|
| Unknown account | Exactly one verification using the dummy hash |
| Inactive account | Exactly one verification using the stored hash |
| Incorrect password | Exactly one verification using the stored hash |

Each case additionally verifies:

- HTTP 401 status.
- Identical public invalid-credential message.
- Absence of a refresh cookie.
- Absence of a newly created session record.

The tests observe the real password verification
function through a wrapping mock.

This verifies the intended computational operation count
without relying on unstable wall-clock timing assertions.

All three cases passed in the December 12 backend
regression run.

### 8.5 Remaining Timing Limitations

The mitigation reduces potential timing differences
associated with password verification.

Overall response time can still vary due to:

- Database query duration.
- Password hashing parameters.
- Database cache state.
- System load.
- Network latency.
- Other application processing.

Identical response timing across all login scenarios
has not been established.

The registration endpoint also requires separate
review for potential account enumeration through
duplicate email responses.

## 9. Access Tokens

Access token utilities are implemented in:

```text
backend/app/core/tokens.py
```

The backend issues signed JWT access tokens using HS256.

The default access token lifetime is fifteen minutes.

### 9.1 JWT Claims

| Claim | Responsibility |
|---|---|
| sub | User identifier |
| sid | Authentication session identifier |
| type | Token type, access |
| iss | Expected token issuer |
| aud | Expected token audience |
| iat | Issued-at timestamp |
| nbf | Not-before timestamp |
| exp | Expiration timestamp |
| jti | Unique access token identifier |

### 9.2 JWT Validation

Access token validation requires:

- A valid signature.
- The explicitly permitted HS256 algorithm.
- The configured issuer.
- The configured audience.
- Required token claims.
- Valid temporal claims.
- The access token type.

The backend rejects tokens that fail validation.

### 9.3 Protected API Requests

Protected requests include:

```http
Authorization: Bearer <access_token>
```

The Angular authentication interceptor attaches the
current access token only to eligible application
API destinations.

Access tokens must not be attached to unrelated
external destinations.

## 10. Database-Backed Session Validation

Implementation:

```text
backend/app/api/dependencies.py
```

Protected endpoints use the get_current_user
authentication dependency.

The backend validates:

1. Bearer authentication credentials.
2. JWT signature and claims.
3. Referenced session identifier.
4. Session ownership.
5. Session expiration.
6. Session revocation status.
7. Referenced user existence.
8. User activation status.

```mermaid
flowchart TD
    Request["Protected API request"] --> JWT["Validate JWT"]

    JWT --> ValidToken{"Token valid?"}
    ValidToken -->|No| Denied["HTTP 401"]
    ValidToken -->|Yes| Session["Validate session in PostgreSQL"]

    Session --> ValidSession{"Session valid?"}
    ValidSession -->|No| Denied
    ValidSession -->|Yes| User["Validate active user"]

    User --> Active{"User active?"}
    Active -->|No| Denied
    Active -->|Yes| Continue["Continue endpoint authorization"]
```

Access tokens are linked to persistent database sessions.

Revoking a database session invalidates subsequent
protected requests using that session, even before
their JWT access token expires.

Role-protected endpoints additionally retrieve and
validate current database authorization information.

## 11. Refresh Tokens

Refresh token utilities are implemented in:

```text
backend/app/core/tokens.py
```

Refresh tokens use the logical format:

```text
session_id.secret
```

The refresh secret is generated using:

```python
secrets.token_urlsafe(48)
```

The backend stores the SHA-256 hash of the refresh
secret in PostgreSQL.

Refresh secrets are verified using constant-time
hash comparison through hmac.compare_digest.

The raw refresh secret is returned to the browser
through the refresh cookie.

### 11.1 Refresh Session Storage

Table:

```text
refresh_sessions
```

Session records contain:

- Session identifier.
- User identifier.
- Current refresh secret hash.
- Session expiration timestamp.
- Revocation status.
- Creation timestamp.

A user can maintain multiple authentication sessions.

A session identifier remains stable during refresh
token rotation.

## 12. Token Storage

| Authentication data | Storage |
|---|---|
| Password | Argon2id hash in PostgreSQL |
| Dummy password hash | Application memory |
| JWT access token | Angular application memory |
| Raw refresh token | Browser-managed HttpOnly cookie |
| Current refresh secret hash | PostgreSQL |
| Consumed refresh secret hashes | PostgreSQL |
| JWT signing key | Environment-based secret configuration |
| Session revision identifier | Browser localStorage |

Access tokens are not intentionally persisted in
localStorage or sessionStorage.

Refresh cookies remain under browser management.

The session revision mechanism stores a non-sensitive
identifier used for cross-tab coordination.

Authentication tokens are excluded from that mechanism.

In-memory access tokens remain accessible to malicious
JavaScript executing within the same application context.

Cross-site scripting protection and production security
headers therefore remain important.

## 13. Refresh Cookie Configuration

Implementation:

```text
backend/app/core/cookies.py
```

### 13.1 Cookie Attributes

| Attribute | Current configuration |
|---|---|
| Name | refresh_token |
| HttpOnly | true |
| Secure | true when DEBUG=false |
| SameSite | Lax |
| Path | /api/v1/auth |
| Max-Age | Configured refresh lifetime in seconds |
| Domain | Unspecified, host-only cookie |

The default cookie lifetime is seven days.

### 13.2 Development and Production Behavior

| Environment | DEBUG | Secure cookie |
|---|---|---|
| Local HTTP development | true | false |
| Production HTTPS | false | true |
| HTTPS backend testing | false | true |

Production deployment requires HTTPS and appropriate
trusted-origin configuration.

HttpOnly restricts ordinary JavaScript access to the
refresh cookie.

The cookie Path limits the requests for which the
browser sends the cookie.

Cookie attributes work together with server-side
session validation and CSRF protection.

### 13.3 Cookie Lifetime and Session Expiration

The browser cookie receives a Max-Age value based
on REFRESH_TOKEN_DAYS.

Refresh rotation issues a replacement cookie with the
configured cookie lifetime.

The existing database session expiration timestamp
is not extended during rotation.

Consequently, a browser cookie may remain present
after its corresponding database session expires.

The backend rejects expired sessions independently
of browser cookie availability.

### 13.4 HTTPS Test Configuration

Completed during Phase A.2.

The backend TestClient is configured with:

```python
with TestClient(
    app,
    base_url="https://testserver",
) as test_client:
    yield test_client
```

This enables backend tests to send Secure refresh
cookies with DEBUG=false.

The application cookie security configuration
remains unchanged.

The test configuration simulates HTTPS request
semantics without performing real TLS termination.

Actual browser cookie behavior and production HTTPS
remain subject to deployment verification.

## 14. Refresh Token Rotation

Endpoint:

```http
POST /api/v1/auth/refresh
```

Required request information includes:

- A valid refresh token cookie.
- The CSRF intent header.
- An accepted request origin.

### 14.1 Rotation Workflow

1. Parse the refresh token.
2. Retrieve and lock the corresponding database session.
3. Validate session revocation status.
4. Verify the supplied refresh secret.
5. Validate session expiration.
6. Validate the user account.
7. Insert the consumed refresh secret hash into history.
8. Generate a new refresh secret.
9. Replace the current stored secret hash.
10. Commit the database transaction.
11. Issue a new access token.
12. Replace the browser refresh cookie.

```mermaid
flowchart TD
    Refresh["Refresh request"] --> Lock["Lock session row"]
    Lock --> Check["Validate secret and session"]
    Check --> Valid{"Valid refresh?"}

    Valid -->|Yes| History["Store consumed secret hash"]
    History --> Rotate["Generate replacement secret"]
    Rotate --> Commit["Commit rotation"]
    Commit --> Tokens["Return access token and cookie"]

    Valid -->|No| Reject["Reject or revoke session"]
    Reject --> Unauthorized["HTTP 401"]
```

The refresh token history insertion and replacement
secret hash update occur in the same transaction.

Refresh responses include:

```http
Cache-Control: no-store
```

Invalid refresh sessions return HTTP 401 and attempt
to clear the refresh cookie.

## 15. Refresh Token Reuse Detection

Previously consumed valid refresh secret hashes are
retained in:

```text
refresh_token_history
```

When the supplied secret does not match the current
stored hash, the backend checks consumed-token history
for the corresponding session.

### 15.1 Reuse Detection Behavior

| Condition | Result |
|---|---|
| Current valid refresh secret | Rotate refresh token |
| Previously consumed valid secret | Revoke affected session |
| Unknown incorrect secret | Reject without revoking session |
| Expired session with valid secret | Revoke and reject |
| Inactive account with valid secret | Revoke and reject |
| Already revoked session | Reject |

An unknown incorrect secret does not establish
that a previously valid refresh token was replayed.

Revocation is applied to known consumed-token reuse.

This reduces the possibility of revoking another
user's session by submitting an unrelated secret.

### 15.2 Revocation Scope

Reuse detection revokes the affected authentication
session.

Other distinct sessions belonging to the same user
are not automatically revoked.

Account-wide session revocation is outside the
current implementation.

## 16. Concurrent Refresh Handling

PostgreSQL row-level locking coordinates refresh
operations for the same session.

The backend uses:

```python
.with_for_update()
```

This serializes transactions that lock the same
refresh session.

### 16.1 Concurrent Replay Scenario

```mermaid
sequenceDiagram
    participant A as Request A
    participant B as Request B
    participant DB as PostgreSQL

    A->>DB: Lock session
    B->>DB: Wait for session lock
    A->>DB: Rotate token and record history
    DB-->>A: Commit rotation
    DB-->>B: Acquire session lock
    B->>DB: Detect consumed token reuse
    B->>DB: Revoke session
```

Concurrent use of the same original refresh secret
can trigger replay detection after the first request
successfully rotates it.

The frontend coordinates refresh requests to reduce
avoidable concurrent token reuse.

The backend regression suite includes concurrent
refresh behavior verification.

Actual browser concurrency remains subject to
Step 23 integration testing.

## 17. Angular Authentication Architecture

Main location:

```text
frontend/src/app/core/
```

### 17.1 Authentication Components

| Component | Responsibility |
|---|---|
| AuthService | Authentication API communication |
| AuthStore | Reactive authentication state |
| AuthFacade | Authentication workflow orchestration |
| AuthLifecycleService | Operation and generation coordination |
| AuthTabService | Cross-tab session coordination |
| TokenRefreshService | Shared refresh operations |
| AuthInterceptor | Eligible access token attachment |
| RefreshInterceptor | Restricted automatic refresh and retries |
| ErrorInterceptor | Error propagation and restricted logging |
| Route guards | Authentication-aware navigation |
| Return URL utility | Internal redirect destination validation |

These components cooperate to maintain consistent
frontend authentication behavior.

Backend authentication and authorization remain
authoritative.

## 18. Angular Authentication State

Implementation:

```text
frontend/src/app/core/stores/auth.store.ts
```

AuthStore maintains:

- Current access token.
- Current user.
- Current roles.
- Authentication status.

Computed state includes:

- isAuthenticated.
- isAdmin.
- isInitialized.
- isLoading.

Authenticated state requires an authenticated status,
an access token and current user information.

Administrative state additionally requires the admin role.

Backend role names are normalized to lowercase when
stored in the frontend authentication state.

No backend permissions are modified through frontend
role normalization.

## 19. Automatic Access Token Refresh

Implemented through TokenRefreshService and
RefreshInterceptor.

### 19.1 Supported Requests

Automatic refresh is restricted to explicitly supported
protected GET requests.

Supported endpoints include:

- /api/v1/auth/me
- /api/v1/users/me/roles
- /api/v1/admin/users
- /api/v1/admin/stats

### 19.2 Refresh Sequence

```mermaid
sequenceDiagram
    participant UI as Angular feature
    participant HTTP as Refresh interceptor
    participant Auth as Refresh service
    participant API as FastAPI

    UI->>HTTP: Protected GET request
    HTTP->>API: Request with access token
    API-->>HTTP: HTTP 401

    HTTP->>Auth: Request coordinated refresh
    Auth->>API: Refresh cookie + CSRF header
    API-->>Auth: New access token and cookie

    Auth-->>HTTP: Updated access token
    HTTP->>API: Retry eligible request once
    API-->>UI: Protected response
```

### 19.3 Refresh Restrictions

- HTTP 403 does not initiate token refresh.
- Automatic retries are limited to supported requests.
- Eligible protected requests are retried at most once.
- Refresh failures are propagated appropriately.
- Authentication lifecycle changes invalidate stale operations.
- Refresh coordination prevents unnecessary duplicate requests.
- Unsupported requests are excluded from automatic refresh.

Multiple eligible requests can share the same in-flight
refresh operation.

Late HTTP 401 responses are handled with awareness
of the current access token and authentication state.

## 20. Authentication Lifecycle Coordination

AuthFacade and AuthLifecycleService coordinate:

- Login.
- Logout.
- Account changes.
- Session restoration.
- Access token refresh.
- Pending authentication requests.

Authentication generations identify the currently
valid authentication lifecycle operation.

Generation validation reduces the risk of outdated
asynchronous responses overwriting newer authentication
state.

Login and logout invalidate the previous local
authentication generation before starting a new
operation.

The facade coordinates with existing refresh operations
before proceeding with cookie-changing authentication
workflows.

### 20.1 Intended Race Protection

Lifecycle coordination is designed to prevent:

- Stale access tokens replacing newer credentials.
- Outdated user responses restoring a previous identity.
- Older requests being retried under a different user.
- Conflicting login and logout operations.
- Avoidable overlapping refresh operations.

Isolated frontend tests cover lifecycle behavior,
refresh coordination and authentication orchestration.

Real network interruption and browser concurrency
remain part of integration acceptance testing.

## 21. Startup Session Restoration

Implementation:

```text
frontend/src/app/app.config.ts
```

Angular registers application initialization through:

```typescript
provideAppInitializer(() =>
  inject(AuthFacade).initialize()
)
```

### 21.1 Restoration Workflow

1. Application initialization begins.
2. AuthFacade checks initialization state.
3. The refresh service attempts session recovery.
4. A valid refresh cookie produces an access token.
5. User information and assigned roles are retrieved.
6. Authentication state is validated.
7. AuthStore is populated.
8. Application initialization completes.

```mermaid
flowchart TD
    Startup["Angular startup"] --> Restore["Attempt session restoration"]
    Restore --> Valid{"Refresh successful?"}

    Valid -->|Yes| Load["Load user and roles"]
    Valid -->|No| Anonymous["Clear local session"]

    Load --> Account{"Session and account valid?"}
    Account -->|Yes| Authenticated["Authenticated state"]
    Account -->|No| Anonymous

    Authenticated --> Ready["Authentication ready"]
    Anonymous --> Ready
```

Initialization failures do not grant authenticated
navigation.

Route guards wait until authentication initialization
is completed and authentication is no longer busy
or loading.

Browser restoration behavior after reload requires
full-stack integration verification.

## 22. Cross-Tab Session Coordination

Implementation:

```text
frontend/src/app/core/services/auth-tab.ts
```

Browser tabs share the refresh cookie but maintain
separate in-memory access tokens.

AuthTabService coordinates browser authentication
operations and session revisions.

### 22.1 Coordination Mechanisms

| Mechanism | Responsibility |
|---|---|
| Web Locks API | Exclusive authentication operations |
| BroadcastChannel | Session-change notifications |
| Storage events | Detect shared revision changes |
| localStorage revision | Track current browser session revision |
| Lifecycle generation | Invalidate outdated local operations |
| AbortController | Lock acquisition timeout |

### 22.2 Browser Coordination Identifiers

| Identifier | Value |
|---|---|
| Web Lock | auth-practice-session-lock |
| Broadcast channel | auth-practice-session |
| Storage key | auth-practice-session-revision |

The revision identifier does not contain:

- Access tokens.
- Refresh secrets.
- Passwords.
- User profile information.
- Authorization credentials.

### 22.3 Cross-Tab Session Changes

Login and logout publish session revision changes.

Other tabs detect the changed revision through
BroadcastChannel or browser storage events.

When another session revision is detected, the service:

1. Updates the observed revision.
2. Invalidates the local authentication lifecycle.
3. Clears local authentication state.

The implementation does not broadcast access tokens
between browser tabs.

### 22.4 Exclusive Locking

Authentication operations acquire an exclusive Web Lock.

After lock acquisition, the service validates that the
current session revision remains valid.

The operation remains under the lock until its
observable completes or fails.

Lock acquisition has a 30-second timeout.

The acquisition timeout is cleared when the lock
is successfully acquired.

The acquisition timeout does not independently limit
the duration of the protected operation.

When the Web Locks API is unavailable, the coordinated
operation fails without bypassing its locking requirement.

### 22.5 Automated Verification

Test file:

```text
frontend/src/app/core/services/auth-tab.spec.ts
```

Thirteen tests cover:

- Session revision publication.
- Broadcast session synchronization.
- Duplicate revision notification handling.
- Relevant and unrelated storage events.
- Storage clearing.
- Stale session rejection.
- Exclusive lock acquisition.
- Operation completion under a lock.
- Session changes during lock acquisition.
- Unavailable Web Locks.
- Lock acquisition timeout.
- Error propagation and timer cleanup.
- Event listener and broadcast channel cleanup.

All thirteen cases passed during Step 22.

These tests simulate browser APIs.

### 22.6 Browser Acceptance Requirements

Real browser testing must cover:

- Supported browser Web Locks behavior.
- Unsupported Web Locks behavior.
- Restricted localStorage access.
- Missing BroadcastChannel support.
- Multiple tabs refreshing simultaneously.
- Background or suspended tabs.
- Session changes during lock acquisition.
- Network interruption while holding a lock.
- Cross-tab logout.
- Account switching across tabs.

The application requires suitable browser support
and secure-context-compatible browser APIs.

## 23. Logout

Endpoint:

```http
POST /api/v1/auth/logout
```

Logout requires CSRF validation.

### 23.1 Backend Logout Behavior

The backend:

1. Reads the refresh cookie when present.
2. Parses the refresh token.
3. Retrieves and locks the corresponding session.
4. Verifies the supplied refresh secret.
5. Marks the valid session as revoked.
6. Commits the session update.
7. Clears the browser refresh cookie.

A missing refresh cookie is accepted.

Malformed or unrelated refresh tokens do not
revoke unrelated authentication sessions.

Logout responses include:

```http
Cache-Control: no-store
```

### 23.2 Frontend Logout Behavior

AppLayout delegates logout to AuthFacade.

The frontend coordinates:

- Duplicate logout prevention.
- Authentication busy-state validation.
- Authentication generation invalidation.
- Local authentication state cleanup.
- Waiting for active refresh operations.
- Exclusive cross-tab session locking.
- Session revision publication.
- Backend logout requests.
- Navigation to login.

Logout operation state remains active until
navigation completes.

### 23.3 Logout Failure Handling

If backend logout fails, the frontend clears local
authentication state and navigates to the login page
with a logout failure indicator.

The login page displays a dismissible warning.

Server-side session revocation may remain unconfirmed.

A failed server-side logout can leave an existing
refresh session or browser refresh cookie usable.

Before waiting on refresh or a Web Lock, the client marks its shared
revision with a logout prefix and a fresh random identifier. It stores
no credentials. Startup retries logout instead of restoring the session.
Refresh checks the marker under the session lock. Login first confirms
any outstanding logout under the same lock.

The client schedules retries after 5, 30 and 120 seconds and on browser
online events. Busy operations can skip retries. Reload also retries.
A retry checks the original revision after taking the lock so it cannot
act on a replacement session. The logout HTTP timeout is ten seconds.

The marker is a browser safeguard. Server revocation requires API access.
If a revision write fails, the client still attempts immediate server
logout. If both fail, or storage is cleared independently of cookies,
the marker cannot prevent restoration. On a shared browser, clear site
cookies and data before leaving if confirmation is unavailable.

### 23.4 Logout Scope

Logout revokes the authentication session identified
by the valid supplied refresh token.

Other independent authentication sessions belonging
to the same user remain outside the logout operation.

### 23.5 Automated Logout Verification

The AppLayout suite contains fifteen tests covering:

- Successful logout.
- Logout navigation.
- Mobile sidebar cleanup.
- Authentication busy-state protection.
- Duplicate logout prevention.
- Pending logout operation state.
- Pending navigation state.
- Logout failure warnings.
- Navigation errors.
- Navigation cancellation.

Backend tests independently verify database-backed
session revocation.

## 24. Account Switching

Login may establish a new authentication session.

The frontend invalidates outdated authentication
generations during account changes.

Cross-tab session revision coordination reduces the
risk of multiple tabs continuing to use conflicting
local authentication state.

An older independent backend session may remain valid
until it expires or is explicitly revoked.

Account switching and browser cookie replacement
require integration testing to verify session consistency.

## 25. CSRF Protection

Implementation:

```text
backend/app/api/csrf.py
```

Registration, login, refresh and logout require CSRF validation.

### 25.1 Required Header

```http
X-CSRF-Intent: 1
```

### 25.2 Request Validation

The CSRF dependency verifies:

- Presence of the expected custom header.
- Rejection of cross-site Fetch Metadata requests.
- Accepted request origin.
- Referer-derived origin when Origin is unavailable.

Requests failing the CSRF requirements receive HTTP 403.

### 25.3 Current CSRF Scope

All four authentication POST routes use require_csrf.
Login, registration and refresh enforce rate limits.

SameSite cookie configuration supplements explicit
CSRF validation.

## 26. CORS Configuration

Implementation:

```text
backend/app/main.py
```

CORS middleware supports:

- Explicit configured trusted origins.
- Credentialed requests.
- GET and POST methods.
- Authorization headers.
- Content-Type headers.
- X-CSRF-Intent headers.

Default development origins include:

```text
http://localhost:4200
http://localhost:8000
```

Production trusted origins must match the deployed
frontend and API configuration.

CORS operates alongside authentication, authorization,
cookie protection and CSRF validation.

Production credentialed browser requests require
separate acceptance testing.

## 27. Authentication Rate Limiting

Implementation:

```text
backend/app/core/rate_limit.py
```

Redis stores temporary authentication request counters.

Counter updates and expiration use an atomic
Redis Lua operation.

### 27.1 Current Rate Limits

| Endpoint | Limit | Window | Key scope |
|---|---:|---|---|
| Login | 10 requests | 60 seconds | Client IP |
| Registration | 5 requests | 3600 seconds | Client IP |
| Refresh | 30 requests | 60 seconds | Client IP |

### 27.2 Rate-Limit Responses

Requests exceeding their configured limit receive
HTTP 429.

The response includes a Retry-After header.

### 27.3 Redis Failure Behavior

When Redis rate-limit enforcement fails, authentication
requests receive HTTP 503.

The backend does not silently disable authentication
rate limiting when Redis is unavailable.

### 27.4 Client Identification

The rate limiter uses the immediate request client
address available in request.client.host.

Application code does not directly trust arbitrary
client-supplied X-Forwarded-For headers.

When deploying behind a reverse proxy, trusted
proxy configuration must be reviewed to ensure
client addresses are handled appropriately.

### 27.5 Current Rate-Limiting Limitations

- Rate limiting applies to login, registration and refresh.
- Counters are scoped to client IP addresses.
- Redis rate-limit counters are temporary.
- Redis restarts remove existing counters.
- Account-specific authentication throttling is not implemented.
- Shared IPs share the refresh quota. Validate the threshold behind the deployment proxy. HTTP 429 and 503 leave the server session intact, but Angular clears local state on refresh failure.

These limitations require review during Step 24.

## 28. Authentication UI

### 28.1 Login Page

Location:

```text
frontend/src/app/features/auth/pages/login/
```

Implemented behavior:

- Reactive form validation.
- Credential submission.
- Password visibility.
- Duplicate submission prevention.
- Authentication busy-state handling.
- Contextual authentication errors.
- Safe return URL validation.
- Successful authentication navigation.
- Password cleanup.
- Session-change handling.
- Logout failure warning dismissal.
- Lifecycle-aware subscription cleanup.

The login page suite contains 35 tests.

### 28.2 Registration Page

Location:

```text
frontend/src/app/features/auth/pages/register/
```

Implemented behavior:

- Email validation.
- Password length validation.
- Password confirmation.
- Password length feedback.
- Password visibility controls.
- Registration payload preparation.
- Duplicate submission prevention.
- Contextual registration errors.
- Successful registration state.
- Form cleanup.
- Navigation to login.
- Lifecycle-aware subscription cleanup.

The registration page suite contains 47 tests.

### 28.3 Safe Return URL Validation

Location:

```text
frontend/src/app/core/utils/return-url.ts
```

Allowed post-login destinations:

- /dashboard
- /profile
- /admin
- /admin/users

Other values fall back to /dashboard.

The implementation rejects external destinations,
unsupported schemes, malformed URLs and other
non-allowlisted values.

The return URL suite contains 44 tests.

Administration routes remain subject to role guards
and independent backend authorization.

### 28.4 Authentication Readiness and Route Guards

Location:

```text
frontend/src/app/core/guards/
```

The authentication, guest and role guards wait
for authentication readiness.

The dedicated guard suite contains seventeen tests.

The tests cover:

- Protected route access.
- Guest-only route access.
- Login redirects.
- Required role validation.
- Missing and malformed role configuration.
- Authentication initialization.
- Authentication loading and busy states.

## 29. Authentication Error Logging

Implementation:

```text
frontend/src/app/core/interceptors/errorInterceptor.ts
```

The global error interceptor propagates HTTP errors
and unexpected failures.

Development HTTP error logging contains only:

- HTTP request method.
- HTTP response status.

Production mode disables this explicit HTTP error
logging.

The interceptor's explicit log message excludes:

- Request URLs.
- Query parameters.
- Request bodies.
- Passwords.
- Authorization headers.
- Refresh token information.
- Response error details.

The dedicated error interceptor suite contains
26 tests.

These tests establish the behavior of this interceptor.

Application-wide logging still requires final
security review.

## 30. Authentication Automated Verification

### 30.1 Backend Verification Baseline

Reported on December 12, 2026.

| Metric | Result |
|---|---|
| Test files | 6 |
| Tests passed | 33 |
| Tests failed | 0 |
| Execution time | 4.04 seconds |
| Configuration | DEBUG=false |

### 30.2 Backend Test Suites

| Test suite | Passed |
|---|---:|
| Login rejection | 3 |
| Rate limiting | 1 |
| Role-based authorization | 7 |
| Refresh security | 3 |
| Registration | 7 |
| Session management | 12 |
| Total | 33 |

The backend suite covers registration, credential
rejection, token processing, session revocation,
refresh rotation, replay detection, concurrent refresh,
CSRF protection, role enforcement and rate limiting.

### 30.3 Frontend Verification Baseline

Reported on December 12, 2026.

| Metric | Result |
|---|---|
| Test files | 24 |
| Tests passed | 522 |
| Tests failed | 0 |
| Execution time | 14.49 seconds |
| Application TypeScript compilation | Passed |
| Test TypeScript compilation | Passed |
| Angular production build | Passed |
| npm audit | 0 vulnerabilities reported |

### 30.4 Step 22 Authentication Test Expansion

| Test area | Tests in updated suite |
|---|---:|
| Cross-tab session coordination | 13 |
| Authentication and role guards | 17 |
| Safe return URL validation | 44 |
| Global error interceptor | 26 |
| Login behavior | 35 |
| Registration behavior | 47 |
| AppLayout logout behavior | 15 |
| Role-based sidebar behavior | 31 |

Step 22 introduced 224 net new frontend tests.

Authentication services, authentication state,
interceptors and lifecycle orchestration are also
covered by the existing verification suites.

### 30.5 Running Backend Tests

Prepare an isolated PostgreSQL test database and
Redis instance.

From the backend directory:

```bash
DEBUG=false python -m pytest tests/ -v
```

Run the login rejection regression cases:

```bash
DEBUG=false python -m pytest tests/test_login_rejection.py -v
```

### 30.6 Running Frontend Tests

From the frontend directory:

```bash
npm test -- --watch=false
```

Verify application and test compilation:

```bash
npx tsc --noEmit -p tsconfig.app.json
npx tsc --noEmit -p tsconfig.spec.json
```

Generate the production build:

```bash
npm run build -- --configuration production
```

Review frontend dependencies:

```bash
npm audit
```

## 31. Known Security Limitations

The following limitations remain relevant to
release verification:

| Area | Limitation |
|---|---|
| Login timing | Identical response timing has not been established |
| Password security | Final hashing parameter review remains pending |
| Account enumeration | Duplicate registration behavior requires review |
| Access tokens | In-memory tokens remain exposed to malicious same-origin JavaScript |
| Cross-tab coordination | Actual browser concurrency remains unverified |
| Browser support | Authentication coordination depends on browser locking and storage capabilities |
| Logout failure | Server-side revocation may remain unconfirmed |
| Cookie security | Real production HTTPS and browser behavior remain unverified |
| Rate limiting | Current limits are IP-based and endpoint-specific |
| Redis persistence | Rate-limit counters are lost after restart |
| Session retention | Automated expired-session and token-history cleanup is not implemented |
| Dependency security | Final backend and frontend dependency review remains pending |
| Account recovery | Password recovery is outside current v1 scope |
| Additional authentication | MFA and email verification are outside current v1 scope |

These limitations must be evaluated during final
security and deployment preparation.

Any release-blocking finding must be resolved before
publishing v1.0.0.

## 32. Security Acceptance Testing

### 32.1 Completed Development Verification

- [x] Registration and input validation.
- [x] Email normalization.
- [x] Duplicate email handling.
- [x] Argon2id-based password verification workflows.
- [x] Successful login.
- [x] Unknown account rejection.
- [x] Inactive account rejection.
- [x] Incorrect password rejection.
- [x] Single password verification for rejected logins.
- [x] Generic invalid-credential responses.
- [x] Absence of rejected-login session creation.
- [x] JWT validation.
- [x] Refresh token rotation.
- [x] Known refresh token replay detection.
- [x] Unknown refresh secret rejection.
- [x] Concurrent refresh regression testing.
- [x] Logout and session revocation.
- [x] Backend CSRF regression testing.
- [x] Trusted-origin regression testing.
- [x] Redis-backed rate-limit regression testing.
- [x] HTTPS TestClient configuration.
- [x] Backend regression testing with DEBUG=false.
- [x] Frontend authentication state testing.
- [x] Authentication lifecycle testing.
- [x] Coordinated token refresh testing.
- [x] Cross-tab service testing using simulated APIs.
- [x] Authentication guard testing.
- [x] Safe return URL testing.
- [x] Global error interceptor testing.
- [x] Login UI behavior testing.
- [x] Registration UI behavior testing.
- [x] Logout UI behavior testing.

### 32.2 Pending Backend Security Verification

- [ ] Review password hashing parameters.
- [ ] Review login timing mitigation.
- [ ] Review account enumeration exposure.
- [ ] Review JWT signing key configuration.
- [ ] Verify complete JWT validation requirements.
- [ ] Verify session expiration boundaries.
- [ ] Review authentication rate-limit scope.
- [ ] Verify Redis failure behavior.
- [ ] Review current CSRF scope.
- [ ] Review sensitive information exposure.
- [ ] Review application logging.
- [ ] Review backend dependency vulnerabilities.
- [ ] Run final release-candidate backend regression tests.

### 32.3 Pending Frontend Integration Verification

- [ ] Verify successful real browser registration and login.
- [ ] Verify invalid and inactive account rejection.
- [ ] Verify session restoration after reload.
- [ ] Verify expired refresh cookie handling.
- [ ] Verify revoked refresh session handling.
- [ ] Verify concurrent protected GET requests.
- [ ] Verify shared in-flight refresh requests.
- [ ] Verify late HTTP 401 handling.
- [ ] Verify retry occurs at most once.
- [ ] Verify HTTP 403 does not trigger refresh.
- [ ] Verify unrelated requests are excluded from retry.
- [ ] Verify account switching and stale requests.
- [ ] Verify logout during active refresh.
- [ ] Verify simultaneous authentication operations.
- [ ] Verify real multi-tab session coordination.
- [x] Verify cross-tab logout synchronization.
- [ ] Verify unsupported browser locking behavior.
- [ ] Verify network interruption handling.
- [x] Verify logout failure warnings.
- [x] Verify reload behavior after failed logout.
- [ ] Verify access tokens are absent from persistent storage.
- [ ] Verify sensitive data is absent from browser logs.

### 32.4 Pending Deployment Verification

- [ ] Verify production HTTPS.
- [ ] Verify DEBUG=false.
- [ ] Verify Secure refresh cookies.
- [ ] Verify HttpOnly refresh cookies.
- [ ] Verify SameSite configuration.
- [ ] Verify cookie Path and expiration behavior.
- [ ] Verify explicit trusted origins.
- [ ] Verify credentialed CORS configuration.
- [ ] Verify reverse-proxy client identification.
- [ ] Verify authentication secret protection.
- [ ] Verify production dependencies.
- [ ] Review production security headers.
- [ ] Review session retention requirements.
- [ ] Document remaining security risks.
- [ ] Resolve release-blocking security findings.

See the consolidated verification plan in
[Security Testing](security-testing.md).

## 33. Implementation Status

### 33.1 Completed Authentication Implementation

- [x] User registration.
- [x] Default USER role assignment.
- [x] Argon2id password hashing.
- [x] Login timing mitigation.
- [x] Generic rejected-login responses.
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
- [x] CSRF checks on all four authentication POST routes.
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
- [x] Authentication readiness checks.
- [x] Protected route navigation.
- [x] Safe internal return URLs.
- [x] Login and registration UI.
- [x] Logout failure notification.
- [x] Restricted HTTP error logging.

### 33.2 Completed Automated Verification

- [x] Backend corrections completed through PR #14.
- [x] Three dedicated login rejection regression tests.
- [x] HTTPS backend TestClient configuration.
- [x] Reported backend baseline of 33 passing tests.
- [x] Step 22 frontend verification through PR #15.
- [x] Reported frontend baseline of 522 passing tests.
- [x] TypeScript application compilation.
- [x] TypeScript test compilation.
- [x] Angular production build.
- [x] Frontend dependency audit.

### 33.3 Remaining Verification

- [ ] Full-stack authentication integration testing.
- [ ] Real browser concurrency verification.
- [ ] Browser security acceptance testing.
- [ ] Final application and dependency security review.
- [ ] Production cookie and CORS verification.
- [ ] Production HTTPS verification.
- [ ] Production deployment verification.
- [ ] Resolution of release-blocking security findings.
- [ ] Final v1.0.0 release acceptance.

## 34. Security Standards and References

The project uses the following resources as
security design and verification references:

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

Auth Practice implements a custom authentication API.

A complete OAuth 2.0 authorization server and
OpenID Connect integration are outside v1 scope.

Passing automated tests does not establish formal
OWASP compliance or constitute an independent
security audit.

## 35. Current Development Checkpoint

Date: December 12, 2026.

Authentication and session-management features
are implemented.

Phase A backend corrections and Step 22 frontend
verification are completed.

Current reported verification baseline:

- 33 passing backend tests.
- 522 passing frontend tests.
- 555 passing automated tests in total.
- Backend regression testing with DEBUG=false.
- Successful TypeScript compilation.
- Successful Angular production build.
- Zero vulnerabilities reported by the latest npm audit.

The current development task is documentation
synchronization.

The next development phase is Step 23, full-stack
integration testing.

Final authentication security acceptance and production
deployment verification remain pending.

## 36. Related Documentation

- [Authorization](authorization.md)
- [Security Testing](security-testing.md)
- [Backend Architecture](../architecture/backend-architecture.md)
- [Frontend Architecture](../architecture/frontend-architecture.md)
- [Database Design](../database/database-design.md)
- [Project Roadmap](../../TODO.md)
- [Project README](../../README.md)
