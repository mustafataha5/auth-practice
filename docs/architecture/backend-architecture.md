
# Backend Architecture

**Last updated:** December 12, 2026

**API version:** 0.1.0

**Target application release:** v1.0.0

**Status:** Backend feature implementation and Phase A
corrections are completed through PR #14.

The latest reported backend regression run contains
33 passing tests with DEBUG=false.

Frontend automated verification was subsequently
completed through PR #15.

Full-stack integration, final security verification,
production deployment and release acceptance remain pending.

## 1. Architecture Principles

- Separation of concerns.
- Modular API routing.
- Service-based business logic.
- Explicit request and response contracts.
- Dependency injection.
- Database-backed session validation.
- Server-side authorization enforcement.
- Secure-by-design and defense-in-depth principles.
- Least-privilege access control.
- Environment-based configuration.
- Maintainability and correctness.
- Minimal unnecessary complexity.
- Automated regression testing.

## 2. Technology Stack

| Component | Technology | Responsibility |
|---|---|---|
| Programming language | Python | Backend implementation |
| API framework | FastAPI | REST endpoints and dependency injection |
| Validation | Pydantic | Request and response schemas |
| ORM | SQLAlchemy 2.x | Database access and transactions |
| Database driver | Psycopg | PostgreSQL connectivity |
| Migrations | Alembic | Database schema versioning |
| Database | PostgreSQL 17 | Persistent application data |
| Password hashing | Argon2id, pwdlib | Password protection |
| Access tokens | JWT, PyJWT | Short-lived authentication credentials |
| Session management | PostgreSQL | Refresh sessions and token history |
| Rate limiting | Redis 7 | Temporary request counters |
| Testing | Pytest, FastAPI TestClient | Automated backend verification |
| Infrastructure | Docker Compose | Local infrastructure management |
| ASGI server | Uvicorn | Application execution |

## 3. System Architecture

```mermaid
flowchart TD
    Angular["Angular SPA"] -->|"HTTPS / REST"| API["FastAPI"]

    API --> Routes["API Routes"]
    Routes --> Schemas["Pydantic Schemas"]
    Routes --> Dependencies["Authentication and Authorization"]
    Routes --> Services["Business Services"]
    Routes --> RateLimit["Rate Limiting"]

    Dependencies --> ORM["SQLAlchemy"]
    Services --> ORM
    Routes --> ORM

    ORM --> DB[("PostgreSQL 17")]
    RateLimit --> Redis[("Redis 7")]
```

HTTPS is the intended production transport.

Local development currently uses HTTP with DEBUG=true.

FastAPI is responsible for validating requests,
authenticating callers and enforcing authorization.

PostgreSQL stores persistent application data and
authentication sessions.

Redis maintains temporary rate-limit counters.

Authentication session integrity depends on PostgreSQL.

## 4. Project Structure

Simplified implemented backend structure:

```text
backend/
├── alembic/
│   ├── versions/
│   └── env.py
├── app/
│   ├── api/
│   │   ├── v1/
│   │   │   └── routes/
│   │   │       ├── auth.py
│   │   │       ├── users.py
│   │   │       └── admin.py
│   │   ├── authorization.py
│   │   ├── csrf.py
│   │   └── dependencies.py
│   ├── core/
│   │   ├── config.py
│   │   ├── cookies.py
│   │   ├── rate_limit.py
│   │   ├── roles.py
│   │   ├── security.py
│   │   └── tokens.py
│   ├── db/
│   │   ├── base.py
│   │   ├── seed_roles.py
│   │   └── session.py
│   ├── models/
│   │   ├── user.py
│   │   ├── role.py
│   │   ├── user_role.py
│   │   ├── refresh_session.py
│   │   └── refresh_token_history.py
│   ├── schemas/
│   │   ├── auth.py
│   │   ├── roles.py
│   │   └── user.py
│   ├── services/
│   │   ├── auth_service.py
│   │   └── session_service.py
│   └── main.py
├── tests/
│   ├── conftest.py
│   ├── test_login_rejection.py
│   ├── test_registration.py
│   ├── test_sessions.py
│   ├── test_rbac.py
│   ├── test_refresh_security.py
│   └── test_rate_limit.py
├── alembic.ini
└── requirements.txt
```

Package initialization files are omitted from this
simplified structure.

## 5. Architectural Layers

### 5.1 Application Entry Point

Location:

```text
app/main.py
```

Responsibilities:

- Initialize the FastAPI application.
- Register API routers.
- Configure CORS middleware.
- Expose application and database health endpoints.
- Define application metadata and API version.

### 5.2 API Layer

Location:

```text
app/api/
```

Responsibilities:

- HTTP request handling.
- Dependency injection.
- Request validation.
- Response serialization.
- Authentication dependencies.
- Authorization dependencies.
- CSRF validation.
- HTTP error responses.

Authentication and session-management business logic
is delegated to the service layer.

Simple read-only administration queries are currently
implemented directly within their route handlers.

### 5.3 Service Layer

Location:

```text
app/services/
```

| Service | Responsibility |
|---|---|
| auth_service.py | User registration and default role assignment |
| session_service.py | Credential verification, login, refresh rotation and logout |

The service layer centralizes authentication and
session-management operations.

Session creation is performed only after successful
credential and account-state validation.

### 5.4 Core Layer

Location:

```text
app/core/
```

| Module | Responsibility |
|---|---|
| config.py | Environment-based application settings |
| security.py | Password hashing and verification |
| tokens.py | Access and refresh token utilities |
| cookies.py | Refresh cookie creation and clearing |
| roles.py | Supported backend role definitions |
| rate_limit.py | Redis-backed rate limiting |

### 5.5 Database Layer

Location:

```text
app/db/
```

Responsibilities:

- SQLAlchemy database configuration.
- Database session lifecycle.
- Declarative model base.
- Database dependency injection.
- Initial role seeding.

Database schema changes are managed using Alembic.

### 5.6 Models and Schemas

SQLAlchemy models represent persistent database entities.

Pydantic schemas define API request and response contracts.

Separating database models from API schemas helps prevent
accidental exposure of internal database fields, including
password hashes and refresh token information.

## 6. API Architecture

Authentication, user and administration endpoints use
the versioned prefix:

```text
/api/v1
```

### 6.1 API Contract

| Method | Path | Access | Success response |
|---|---|---|---|
| POST | /auth/register | Public, rate-limited, CSRF validation | 201 UserResponse |
| POST | /auth/login | Public, rate-limited, CSRF validation | 200 TokenResponse + refresh cookie |
| POST | /auth/refresh | Valid refresh cookie, CSRF validation and IP rate limit | 200 TokenResponse + rotated cookie |
| POST | /auth/logout | CSRF validation; refresh cookie when present | 200 LogoutResponse |
| GET | /auth/me | Valid Bearer authentication | 200 UserResponse |
| GET | /users/me/roles | Valid Bearer authentication | 200 UserRolesResponse |
| GET | /admin/users | Administrator | 200 AdminUserResponse[] |
| GET | /admin/stats | Administrator | 200 AdminStatsResponse |

Paths in the table are relative to `/api/v1`.

### 6.2 Health Endpoints

Health endpoints are available outside the versioned
API prefix.

| Method | Path | Responsibility |
|---|---|---|
| GET | /health | Confirm application availability |
| GET | /health/db | Internal app only, SELECT 1 returns 200 or database failure returns 503 |

The application health endpoint does not independently
verify all infrastructure dependencies.

A dedicated Redis health API endpoint is not currently
implemented.

### 6.3 API Documentation

Only DEBUG=true enables interactive API documentation and
an OpenAPI schema at:

```text
/docs
/redoc
/openapi.json
```

Keep DEBUG=false in production. Run app.main:internal_app only on a private listener outside the public proxy.

## 7. Authentication Architecture

### 7.1 Registration

The registration endpoint delegates account creation
to the authentication service.

Responsibilities include:

- Request validation.
- Email normalization.
- Password hashing.
- Duplicate email handling.
- Default role assignment.
- User response serialization.

Registration is protected by a Redis-backed rate limiter.

The response excludes the user's password hash.

### 7.2 Login

The login endpoint delegates credential verification
and session creation to the session service.

Successful authentication returns:

- A short-lived JWT access token.
- Access token expiration information.
- Bearer token type.
- A browser-managed HttpOnly refresh cookie.

Invalid credentials return HTTP 401.

Login is protected by a Redis-backed rate limiter.

Token responses include:

```http
Cache-Control: no-store
```

### 7.3 Login Timing Protection

Implemented on December 12, 2026, through PR #14.

Location:

```text
app/services/session_service.py
```

The credential verification service performs one
password verification per login attempt reaching
`login_user()`.

A dummy password hash is generated once per process.

```python
_DUMMY_PASSWORD_HASH = hash_password(
    secrets.token_urlsafe(32)
)
```

The hash is used when the requested account does not exist.

```mermaid
flowchart TD
    Login["Login request"] --> Lookup["Look up normalized email"]
    Lookup --> Exists{"Account exists?"}

    Exists -->|Yes| Real["Select stored password hash"]
    Exists -->|No| Dummy["Select dummy password hash"]

    Real --> Verify["Verify password once"]
    Dummy --> Verify

    Verify --> Valid{"Existing active account and valid password?"}
    Valid -->|Yes| Session["Create refresh session"]
    Valid -->|No| Reject["Return generic HTTP 401"]

    Session --> Issue["Issue access token and refresh cookie"]
```

| Login scenario | Verification behavior | Result |
|---|---|---|
| Unknown account | Verify against dummy hash | HTTP 401 |
| Inactive account | Verify against stored hash | HTTP 401 |
| Incorrect password | Verify against stored hash | HTTP 401 |
| Valid active account | Verify against stored hash | Authenticated session |

Rejected credentials return:

```json
{
  "detail": "Invalid email or password"
}
```

Rejected login attempts issue no refresh cookie and
create no authenticated session.

Three dedicated regression cases verify:

- Exactly one password verification.
- Correct password hash selection.
- Consistent rejection responses.
- Absence of refresh cookies.
- Absence of newly created sessions.

This mitigation reduces potential account enumeration
through password verification timing.

Database lookup duration, account-specific hashing
parameters, system load and other processing differences
may still affect the overall response time.

Identical response timing has not been established.

### 7.4 Protected Request Validation

Protected endpoints use the `get_current_user`
authentication dependency.

Location:

```text
app/api/dependencies.py
```

The dependency:

1. Extracts Bearer authentication credentials.
2. Decodes and validates the JWT access token.
3. Extracts the user ID and session ID.
4. Retrieves the corresponding database session.
5. Verifies that the session belongs to the user.
6. Rejects revoked or expired sessions.
7. Retrieves the current user account.
8. Rejects missing or inactive users.
9. Returns the authenticated user.

Invalid authentication returns HTTP 401.

```mermaid
flowchart TD
    Request["Protected API request"] --> JWT["Validate JWT"]
    JWT --> Session["Validate database session"]
    Session --> User["Validate active user"]
    User --> Permission{"Role required?"}

    Permission -->|Yes| RBAC["Check database roles"]
    Permission -->|No| Endpoint["Execute endpoint"]

    RBAC -->|Allowed| Endpoint
    RBAC -->|Denied| Forbidden["403 Forbidden"]
```

Failed JWT, session or user validation returns
HTTP 401 before endpoint execution.

Access tokens are validated against persistent session
and account state.

This allows session revocation to invalidate subsequent
protected requests before the JWT expires.

## 8. Session Management

Location:

```text
app/services/session_service.py
```

Implemented responsibilities include:

- Session creation.
- Refresh token rotation.
- Refresh token reuse detection.
- Concurrent refresh handling.
- Session expiration.
- Session revocation.
- Logout.

PostgreSQL stores refresh session information and
consumed-token history.

### 8.1 Session Creation

Following successful credential verification:

1. Generate a unique session identifier.
2. Generate a refresh token and its hash.
3. Create a database refresh session.
4. Store the refresh token hash.
5. Commit the transaction.
6. Generate the JWT access token.
7. Return the access token and raw refresh token
   to the API layer.

The API layer places the raw refresh token in the
browser-managed refresh cookie.

### 8.2 Refresh Token Rotation

Refresh operations acquire a PostgreSQL row-level
lock using `SELECT FOR UPDATE`.

The lock coordinates concurrent refresh operations
for the same session.

The service:

1. Parses the refresh token.
2. Retrieves and locks the corresponding session.
3. Validates the session and refresh secret.
4. Checks session expiration and account state.
5. Records the consumed token hash.
6. Generates a replacement refresh token.
7. Updates the stored token hash.
8. Commits the rotation transaction.
9. Issues a new access token and refresh cookie.

Consumed-token history and the replacement token hash
are committed within the same transaction.

### 8.3 Refresh Token Reuse Detection

A previously consumed valid refresh token can indicate
token replay.

When a known consumed token is presented, the service
revokes the corresponding session.

An unrelated invalid secret does not automatically
revoke an otherwise valid session.

This distinction prevents an arbitrary invalid secret
from directly triggering session revocation.

Invalid refresh requests return HTTP 401.

### 8.4 Logout

Logout attempts server-side session revocation and
clears the browser refresh cookie.

A missing refresh cookie is accepted so the operation
can safely complete when no session cookie is available.

A valid refresh token identifies the session to revoke.

Subsequent protected requests are rejected when their
associated session has been revoked.

### 8.5 Refresh Cookie Configuration

Location:

```text
app/core/cookies.py
```

| Attribute | Current configuration |
|---|---|
| Name | refresh_token |
| HttpOnly | true |
| Secure | true when DEBUG=false |
| SameSite | Lax |
| Path | /api/v1/auth |
| Lifetime | REFRESH_TOKEN_DAYS |

The default refresh token lifetime is seven days.

The default access token lifetime is fifteen minutes.

Login, refresh and logout responses include
`Cache-Control: no-store`.

Detailed token lifecycle behavior is documented in
[Authentication and Session Management](../security/authentication.md).

## 9. Authorization Architecture

Location:

```text
app/api/authorization.py
```

Backend authorization is implemented using FastAPI
dependencies.

### 9.1 Supported Roles

| Role | Responsibility |
|---|---|
| USER | Standard authenticated account |
| ADMIN | Administrator access to protected admin endpoints |

Backend role names use uppercase values.

The Angular authentication store normalizes role names
to lowercase for frontend navigation and guard checks.

Frontend normalization does not change backend
authorization rules.

### 9.2 Authorization Dependencies

| Dependency | Responsibility |
|---|---|
| get_user_roles | Retrieve current roles from PostgreSQL |
| require_roles | Require at least one permitted role |
| require_admin | Require the ADMIN role |
| require_user | Require USER or ADMIN |

Authorization decisions use roles retrieved from
the database.

Role values supplied by the frontend are untrusted.

Unauthenticated requests return HTTP 401.

Authenticated users with insufficient permissions
receive HTTP 403.

### 9.3 Administration Router

The administration router applies `require_admin`
at the router level.

This protects both current administration endpoints.

All Angular administration features depend on these
server-side access controls.

Frontend navigation visibility and route guards provide
an additional client-side access-control layer.

### 9.4 Role Revocation

Protected administration requests retrieve current
database role assignments.

Removing the ADMIN role prevents subsequent requests
from accessing protected administration endpoints.

Previously issued access tokens do not independently
grant administrative permissions.

Backend regression tests verify role revocation and
rejection of forged role information.

## 10. Administration Endpoints

### 10.1 Admin User Listing

Endpoint:

```http
GET /api/v1/admin/users
```

Required role is ADMIN.

Supported query parameters:

| Parameter | Default | Behavior |
|---|---:|---|
| limit | 50 | Restricted to the range 1–100 |
| offset | 0 | Restricted to non-negative values |

Users are ordered by:

1. Account creation timestamp.
2. User ID as a deterministic secondary ordering field.

Example request:

```http
GET /api/v1/admin/users?limit=21&offset=0
```

Example response:

```json
[
  {
    "id": "00000000-0000-4000-8000-000000000001",
    "email": "user@example.com",
    "is_active": true
  }
]
```

The endpoint returns only fields defined in
AdminUserResponse.

Password hashes, refresh token secrets and internal
session records are excluded.

### 10.2 Frontend Pagination Integration

The Angular administration users page displays
20 records per page.

It requests up to 21 records to determine whether
another page is available.

The current endpoint does not return a total record
count or pagination metadata.

Email search and account status filtering operate
on the frontend's loaded page.

Server-side search and filtering are outside the
current API implementation.

Offset pagination is suitable for the current project
scope. Concurrent database changes may affect page
consistency between separate requests.

### 10.3 Admin Statistics

Endpoint:

```http
GET /api/v1/admin/stats
```

Required role is ADMIN.

Example response:

```json
{
  "total_users": 100,
  "active_users": 85,
  "admin_users": 3
}
```

The statistics are calculated using SQL aggregate queries.

| Field | Meaning |
|---|---|
| total_users | Total registered user accounts |
| active_users | Accounts marked as active |
| admin_users | Distinct users assigned the ADMIN role |

The administrator count includes users assigned
the ADMIN role regardless of account activation status.

The three counts are calculated separately.

They are not guaranteed to represent a single atomic
snapshot during concurrent database updates.

### 10.4 Administration Scope

Current administration endpoints are read-only.

The following operations are outside the current
v1 administration API scope:

- Creating users through the admin API.
- Editing users.
- Deleting users.
- Changing account activation status.
- Assigning or removing roles.

Detailed administration page integration and acceptance
testing remains scheduled for Step 23.

## 11. Request Security

### 11.1 Password Security

Passwords are protected using Argon2id hashing.

Password hashing and verification are centralized in:

```text
app/core/security.py
```

Stored password hashes must never be included in public
API responses or application logs.

Password verification for unknown accounts uses the
dummy hash maintained by the session service.

### 11.2 Token Security

The backend issues short-lived JWT access tokens
and maintains database-backed refresh sessions.

Access token validation includes signature verification
and configured issuer, audience and expiration checks.

Refresh token hashes are stored in PostgreSQL.

Authentication responses are configured to prevent
token caching.

Signing keys must be supplied securely through
environment configuration.

### 11.3 CSRF Protection

Registration, login, refresh and logout enforce CSRF
validation through `require_csrf`.

Location:

```text
app/api/csrf.py
```

Required request header:

```http
X-CSRF-Intent: 1
```

The dependency verifies:

- Presence of the expected custom header.
- Rejection of cross-site Fetch Metadata requests.
- Trusted request origin.
- Referer-derived origin when Origin is unavailable.

Requests that fail CSRF validation receive HTTP 403.

### 11.4 CORS Configuration

CORS middleware is configured in:

```text
app/main.py
```

Current configuration allows:

- Explicit origins from application settings.
- Credentialed requests.
- GET and POST methods.
- Authorization header.
- Content-Type header.
- X-CSRF-Intent header.

Production allowed origins must be configured explicitly.

CORS operates alongside authentication, authorization
and CSRF protection.

### 11.5 Rate Limiting

Redis-backed rate limiting is currently applied to:

- User registration.
- User login.

Rate-limit counters are temporary infrastructure data.

Counter updates and expiration are coordinated through
an atomic Redis operation.

Requests exceeding the configured rate limit receive
HTTP 429.

The response includes Retry-After information.

Redis availability and endpoint-specific rate limits
require final security and deployment verification.

## 12. Database Architecture

Persistent entities include:

| Entity | Responsibility |
|---|---|
| Users | Account identity and password hashes |
| Roles | Supported authorization roles |
| User Roles | User-to-role associations |
| Refresh Sessions | Authentication session lifecycle |
| Refresh Token History | Consumed-token history and replay detection |

SQLAlchemy manages database access and transactions.

Alembic manages schema migrations.

Default roles must be seeded before registration
workflows are used.

Database credentials are supplied through environment
configuration.

Detailed schema documentation is maintained in
[Database Design](../database/database-design.md).

The Phase A backend corrections did not introduce
new database schema requirements.

## 13. Configuration and Dependencies

### 13.1 Environment Configuration

Location:

```text
app/core/config.py
```

Application configuration is managed using
Pydantic settings.

Important configuration variables include:

| Variable | Purpose |
|---|---|
| DEBUG | Development behavior and Secure cookie configuration |
| POSTGRES_USER | Database username |
| POSTGRES_PASSWORD | Database password |
| POSTGRES_DB | Database name |
| DB_HOST | Database host |
| DB_PORT | Database port |
| REDIS_URL | Redis connection URL |
| JWT_SECRET_KEY | JWT signing secret |
| JWT_ISSUER | Expected token issuer |
| JWT_AUDIENCE | Expected token audience |
| ACCESS_TOKEN_MINUTES | Access token lifetime |
| REFRESH_TOKEN_DAYS | Refresh session lifetime |
| CSRF_ALLOWED_ORIGINS | Trusted browser origins |

Passwords, connection credentials and JWT signing keys
must remain outside tracked source files.

Production environment configuration remains pending.

### 13.2 Dependency Corrections

Phase A identified missing runtime dependency
declarations for PyJWT and Redis.

The dependency correction introduced:

```text
PyJWT==2.15.1
redis==7.4.1
```

These packages support JWT processing and Redis-backed
rate limiting.

The following checks were performed during development:

- Installation in a clean Python environment.
- Dependency consistency using pip check.
- Database migration execution.
- Database connectivity.
- Redis connectivity.
- Backend regression testing.

The complete production dependency and vulnerability
review remains scheduled for Step 24.

## 14. Infrastructure

Docker Compose currently manages PostgreSQL and Redis.

| Service | Image | Host binding | Container port |
|---|---|---|---|
| PostgreSQL | postgres:17 | 127.0.0.1:5433 | 5432 |
| Redis | redis:7-alpine | 127.0.0.1:6379 | 6379 |

### 14.1 PostgreSQL

- Persistent volume: postgres_data.
- Environment-based database credentials.
- Database health check using pg_isready.
- Host access restricted to loopback.

### 14.2 Redis

- Temporary rate-limit counters.
- Snapshot persistence disabled.
- Append-only persistence disabled.
- Health check using redis-cli ping.
- Host access restricted to loopback.

Redis rate-limit counters are lost after a restart.

This behavior must be considered during production
rate-limiting infrastructure preparation.

### 14.3 Development Architecture

```mermaid
flowchart TD
    Browser["Browser"] --> Angular["Angular :4200"]
    Angular --> API["FastAPI :8000"]
    API --> PostgreSQL["PostgreSQL :5433"]
    API --> Redis["Redis :6379"]
```

FastAPI and Angular currently run separately from
the infrastructure containers during development.

Full-stack containerization remains planned for Step 25.

## 15. Local Development

### 15.1 Start Infrastructure

From the repository root:

```bash
docker compose up -d
docker compose ps
```

Configure the required environment variables before
starting the services.

Verify that PostgreSQL and Redis are healthy.

### 15.2 Install Backend Dependencies

From the backend directory, create and activate a
Python virtual environment if needed:

```bash
python -m venv .venv
source .venv/bin/activate
```

Install the declared dependencies:

```bash
python -m pip install -r requirements-dev.txt
python -m pip check
```

### 15.3 Database Migrations

After configuring the database connection:

```bash
python -m alembic upgrade head
```

Ensure required default roles are seeded using the
existing role-seeding implementation.

### 15.4 Start the Backend

From the backend directory:

```bash
python -m uvicorn app.main:app --reload --port 8000
```

The conventional local development address is:

```text
http://localhost:8000
```

Use DEBUG=true for the existing local HTTP
development configuration.

Production deployment requires DEBUG=false, HTTPS
and appropriate trusted-origin configuration.

Never commit actual credentials, passwords or
JWT signing keys.

## 16. Backend Testing

The backend uses Pytest and FastAPI TestClient.

### 16.1 Latest Verification Baseline

Reported on December 12, 2026.

| Metric | Result |
|---|---|
| Test files | 6 |
| Tests collected | 33 |
| Tests passed | 33 |
| Tests failed | 0 |
| Execution time | 4.04 seconds |
| Configuration | DEBUG=false |

### 16.2 Test Suites

| Test file | Passed | Responsibility |
|---|---:|---|
| test_login_rejection.py | 3 | Credential rejection and password verification |
| test_rate_limit.py | 1 | Redis-backed rate limiting |
| test_rbac.py | 7 | Role-based authorization |
| test_refresh_security.py | 3 | Refresh replay and concurrent refresh |
| test_registration.py | 7 | Registration and validation |
| test_sessions.py | 12 | Authentication and session lifecycle |
| **Total** | **33** | |

### 16.3 Test Infrastructure

Location:

```text
backend/tests/conftest.py
```

The test infrastructure uses:

- A dedicated PostgreSQL test database.
- SQLAlchemy test sessions.
- Transaction isolation and cleanup.
- FastAPI dependency overrides.
- Default role initialization.
- FastAPI TestClient.
- Redis for dedicated rate-limit verification.

The test database is named:

```text
auth_test_db
```

Test execution must use a disposable test environment.

Never configure tests against production database
infrastructure.

Rate limiting is overridden for general API tests.

Dedicated rate-limiting tests exercise the Redis-backed
implementation separately.

### 16.4 HTTPS Test Configuration

Completed during Phase A.2.

The backend TestClient uses:

```python
with TestClient(
    app,
    base_url="https://testserver",
) as test_client:
    yield test_client
```

This enables the client to send Secure refresh cookies
when DEBUG=false.

The HTTPS base URL simulates secure request transport
within the test environment.

It does not verify actual TLS certificates,
production HTTPS termination or browser behavior.

Production cookie settings remain unchanged.

### 16.5 Login Rejection Regression Tests

Three parameterized cases were added in:

```text
backend/tests/test_login_rejection.py
```

The cases cover:

- Unknown account.
- Inactive account.
- Incorrect password.

The tests observe the real password verification
function using a wrapping mock.

This verifies the number of password verification calls
without relying on unstable wall-clock timing assertions.

Each rejected login must:

- Perform exactly one password verification.
- Use the expected password hash.
- Return HTTP 401.
- Return the generic invalid-credential message.
- Issue no refresh cookie.
- Create no session.

### 16.6 Running Backend Tests

Activate the Python virtual environment and prepare
the PostgreSQL test database and Redis configuration.

From the backend directory:

```bash
DEBUG=false python -m pytest tests/ -v
```

Run login rejection tests independently:

```bash
DEBUG=false python -m pytest tests/test_login_rejection.py -v
```

### 16.7 Verification Limitations

The latest reported backend regression suite passed.

A final release-candidate regression run remains
scheduled before v1.0.0.

Automated tests establish the behavior of tested scenarios.

Full-stack integration, real browser behavior,
production HTTPS and deployment configuration require
separate verification.

## 17. Production Deployment

The following deployment work remains pending:

- Backend production Dockerfile.
- Full-stack Docker Compose deployment.
- Production environment configuration.
- Tracked .env.example without real secrets.
- Production database configuration.
- Secure secret management.
- HTTPS termination.
- Production CORS settings.
- Secure refresh cookie verification.
- Database migration procedure.
- Health and readiness checks.
- Backend and frontend CI verification.
- Production dependency review.
- Release acceptance testing.

The current development configuration has not yet
been verified for production deployment.

## 18. Security Standards

The project uses the following security references:

- OWASP Top 10.
- OWASP Application Security Verification Standard.
- OWASP Cheat Sheet Series.

Implemented controls include:

- Argon2id password hashing.
- Login timing mitigation.
- Generic invalid-credential responses.
- Access token validation.
- Database-backed session validation.
- Refresh token rotation.
- Refresh token reuse detection.
- Server-side authorization.
- CSRF protection.
- Trusted-origin validation.
- Redis-backed rate limiting.
- Restricted response schemas.
- Environment-based secret configuration.

Security controls require verification through
automated tests, integration testing and security review.

The implementation does not claim formal OWASP
compliance or an independent security audit.

## 19. Implementation Status

### Completed Backend Implementation

- [x] FastAPI application.
- [x] Versioned REST API.
- [x] Environment-based configuration.
- [x] PostgreSQL integration.
- [x] SQLAlchemy models and sessions.
- [x] Alembic migrations.
- [x] User registration.
- [x] Password hashing.
- [x] Login.
- [x] JWT access tokens.
- [x] Database-backed session validation.
- [x] Refresh token rotation.
- [x] Refresh token reuse detection.
- [x] Logout and session revocation.
- [x] Role-based authorization.
- [x] Current user endpoint.
- [x] Current user roles endpoint.
- [x] Read-only admin user listing.
- [x] Admin user pagination.
- [x] Admin statistics.
- [x] CSRF protection.
- [x] CORS configuration.
- [x] Redis-backed rate limiting.
- [x] Application health endpoint.
- [x] Database health endpoint.

### Completed Backend Corrections

- [x] PyJWT dependency declaration.
- [x] Redis dependency declaration.
- [x] Clean dependency installation verification.
- [x] Dependency consistency verification.
- [x] HTTPS TestClient configuration.
- [x] Login timing mitigation.
- [x] Unknown-account regression test.
- [x] Inactive-account regression test.
- [x] Incorrect-password regression test.
- [x] Backend regression suite with DEBUG=false.
- [x] Backend baseline of 33 reported passing tests.
- [x] Backend corrections merged through PR #14.

### Pending Verification and Deployment

- [ ] Final release-candidate backend regression testing.
- [ ] Full-stack integration testing.
- [ ] Authentication lifecycle security verification.
- [ ] Real browser refresh cookie verification.
- [ ] Administration API acceptance testing.
- [ ] Final backend dependency vulnerability review.
- [ ] Production environment configuration.
- [ ] Full-stack containerization.
- [ ] CI/CD verification.
- [ ] Production deployment validation.
- [ ] Final v1.0.0 release.

## 20. Current Development Checkpoint

Date: December 12, 2026.

Backend feature implementation and Phase A corrections
are completed.

The latest development verification baseline contains:

- 33 passing backend tests.
- 522 passing frontend tests.
- 555 passing automated tests in total.
- Successful frontend TypeScript compilation.
- Successful Angular production build.
- Zero vulnerabilities reported by the latest npm audit.

Frontend automated verification was merged through PR #15.

The next development phase is Step 23, full-stack
integration testing, following documentation synchronization.

## 21. Related Documentation

- [Frontend Architecture](frontend-architecture.md)
- [Database Design](../database/database-design.md)
- [Authentication](../security/authentication.md)
- [Authorization](../security/authorization.md)
- [Security Testing](../security/security-testing.md)
- [Project Roadmap](../../TODO.md)
- [Project README](../../README.md)
