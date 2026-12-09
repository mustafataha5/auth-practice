
# Backend Architecture

**Last updated:** December 9, 2026

**API version:** 0.1.0

**Target application release:** v1.0.0

**Status:** Backend authentication, session management,
role-based authorization and read-only administration
endpoints are implemented.

The previous backend test baseline reported 30 passing tests.
Final regression testing, security verification and production
deployment remain pending.

## Architecture Principles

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
- Maintainability and minimal unnecessary complexity.

## Technology Stack

| Component | Technology | Responsibility |
|---|---|---|
| API framework | FastAPI | REST endpoints and dependency injection |
| Validation | Pydantic | Request and response schemas |
| ORM | SQLAlchemy 2.x | Database access and transactions |
| Migrations | Alembic | Database schema versioning |
| Database | PostgreSQL 17 | Persistent application data |
| Password hashing | Argon2id | Password protection |
| Access tokens | JWT | Short-lived authentication credentials |
| Session management | PostgreSQL | Refresh sessions and token history |
| Rate limiting | Redis 7 | Temporary request counters |
| Testing | Pytest and HTTPX | Automated backend verification |
| Infrastructure | Docker Compose | Local infrastructure management |

## System Architecture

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
Local development currently uses HTTP.

FastAPI is responsible for validating requests,
authenticating callers and enforcing authorization.

PostgreSQL stores persistent application data and
authentication sessions.

Redis currently supports rate limiting rather than
persistent authentication session storage.

## Project Structure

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

## Architectural Layers

### Application Entry Point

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

### API Layer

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

Business logic for authentication and session management
is delegated to the service layer.

Simple read-only administration queries are currently
implemented directly within their route handlers.

### Service Layer

Location:

```text
app/services/
```

| Service | Responsibility |
|---|---|
| auth_service.py | User registration and default role assignment |
| session_service.py | Login, refresh rotation and logout |

The service layer centralizes authentication and
session-management operations to avoid duplicating
business logic across route handlers.

### Core Layer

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

### Database Layer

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

### Models and Schemas

SQLAlchemy models represent persistent database entities.

Pydantic schemas define API request and response contracts.

Separating database models from API schemas helps prevent
accidental exposure of internal database fields such as
password hashes and refresh token information.

## API Architecture

All authentication, user and administration endpoints
use the versioned prefix:

```text
/api/v1
```

### API Contract

| Method | Path | Access | Success response |
|---|---|---|---|
| POST | /auth/register | Public, rate-limited | 201 UserResponse |
| POST | /auth/login | Public, rate-limited | 200 TokenResponse + refresh cookie |
| POST | /auth/refresh | Valid refresh cookie and CSRF validation | 200 TokenResponse + rotated cookie |
| POST | /auth/logout | CSRF validation; refresh cookie when present | 200 LogoutResponse |
| GET | /auth/me | Valid Bearer authentication | 200 UserResponse |
| GET | /users/me/roles | Valid Bearer authentication | 200 UserRolesResponse |
| GET | /admin/users | Administrator | 200 AdminUserResponse[] |
| GET | /admin/stats | Administrator | 200 AdminStatsResponse |

Paths in the table are relative to `/api/v1`.

### Health Endpoints

Health endpoints are not included under the versioned
API prefix.

| Method | Path | Responsibility |
|---|---|---|
| GET | /health | Confirm application availability |
| GET | /health/db | Confirm database connectivity using SELECT 1 |

The application health endpoint does not independently
verify all infrastructure dependencies.

A dedicated Redis health API endpoint is not currently
implemented.

### API Documentation

FastAPI exposes interactive API documentation and
an OpenAPI schema at:

```text
/docs
/redoc
/openapi.json
```

Production exposure of these endpoints should be
reviewed during deployment preparation.

## Authentication Architecture

### Registration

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

The response does not expose the user's password hash.

### Login

The login endpoint delegates credential validation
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

### Protected Request Validation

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
    Request["Protected API Request"] --> JWT["Validate JWT"]
    JWT --> Session["Validate Database Session"]
    Session --> User["Validate Active User"]
    User --> Permission{"Role required?"}
    Permission -->|Yes| RBAC["Check Database Roles"]
    Permission -->|No| Endpoint["Execute Endpoint"]
    RBAC -->|Allowed| Endpoint
    RBAC -->|Denied| Forbidden["403 Forbidden"]
```

Failed JWT, session or user validation returns
HTTP 401 before endpoint execution.

Access tokens are therefore not treated as completely
stateless authentication credentials.

The database-backed session check allows session
revocation to invalidate subsequent protected requests
even before their JWT expires.

## Session Management

Refresh session operations are maintained in:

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

Refresh token rotation issues a replacement refresh
cookie after successful validation.

Invalid refresh sessions return HTTP 401 and clear
the refresh cookie.

Logout attempts server-side session revocation and
clears the browser refresh cookie.

Logout accepts a missing refresh cookie so the
operation can safely complete without an existing session.

Login, refresh and logout responses include
`Cache-Control: no-store`.

Detailed token lifecycle behavior is documented in:

[Authentication and Session Management](../security/authentication.md).

## Authorization Architecture

Location:

```text
app/api/authorization.py
```

Backend authorization is implemented using FastAPI
dependencies.

### Supported Roles

| Role | Responsibility |
|---|---|
| USER | Standard authenticated account |
| ADMIN | Administrator access to protected admin endpoints |

Backend role names use uppercase values.

The Angular authentication store normalizes role names
to lowercase for frontend navigation and guard checks.

Frontend role normalization does not change backend
authorization rules.

### Authorization Dependencies

| Dependency | Responsibility |
|---|---|
| get_user_roles | Retrieve current roles from PostgreSQL |
| require_roles | Require at least one permitted role |
| require_admin | Require the ADMIN role |
| require_user | Require USER or ADMIN |

Authorization is based on roles retrieved from the
database rather than trusting role values supplied
by the frontend.

Unauthenticated requests return HTTP 401.

Authenticated users with insufficient permissions
receive HTTP 403.

### Administration Router

The administration router applies `require_admin`
at the router level.

This protects both current administration endpoints.

All Angular administration features depend on these
server-side access controls.

Frontend navigation visibility and route guards do not
replace backend authorization.

## Administration Endpoints

### Admin User Listing

Endpoint:

```http
GET /api/v1/admin/users
```

Required role: ADMIN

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

The endpoint returns only the fields defined in
AdminUserResponse.

Password hashes, refresh tokens and internal session
records are not included.

### Frontend Pagination Integration

The Angular administration users page displays
20 records per page.

It requests up to 21 records to determine whether
another page is available.

The current endpoint does not return a total
record count or pagination metadata.

Email search and account status filtering currently
operate on the frontend's loaded page.

Server-side search and filtering are outside the
current API implementation.

Offset pagination is suitable for the current project
scope. Concurrent database changes may affect page
consistency between separate requests.

### Admin Statistics

Endpoint:

```http
GET /api/v1/admin/stats
```

Required role: ADMIN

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

The administrator count includes users assigned the
ADMIN role regardless of their active account status.

The three counts are calculated separately and are not
guaranteed to represent a single atomic snapshot during
concurrent database updates.

### Administration Scope

Current administration endpoints are read-only.

The following operations are outside the current
v1 administration API scope:

- Creating users through the admin API.
- Editing users.
- Deleting users.
- Changing account activation status.
- Assigning or removing roles.

## Request Security

### Password Security

Passwords are protected using Argon2id hashing.

Stored password hashes must never be included in
public API responses or application logs.

### Token Security

The backend issues short-lived JWT access tokens and
maintains database-backed refresh sessions.

Authentication responses are configured to prevent
token caching.

Signing keys and authentication configuration must
be supplied securely through environment configuration.

### CSRF Protection

The refresh and logout endpoints enforce CSRF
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

### CORS Configuration

CORS middleware is configured in app/main.py.

Current configuration allows:

- Explicit origins from application settings.
- Credentialed requests.
- GET and POST methods.
- Authorization header.
- Content-Type header.
- X-CSRF-Intent header.

Production allowed origins must be configured explicitly.

CORS must not be treated as a replacement for
authentication, authorization or CSRF protection.

### Rate Limiting

Redis-backed rate limiting is currently applied to:

- User registration.
- User login.

Rate-limit counters are temporary infrastructure data.

Redis is not currently used as the authoritative
authentication session store.

Additional endpoint-specific limits and Redis failure
behavior should be reviewed during security verification.

## Database Architecture

Persistent entities include:

| Entity | Responsibility |
|---|---|
| Users | Account identity and password hashes |
| Roles | Supported authorization roles |
| User Roles | User-to-role associations |
| Refresh Tokens | Authentication sessions |
| Refresh Token History | Consumed token and replay detection history |

SQLAlchemy manages database access.

Alembic manages schema migrations.

The default roles must be seeded before registration
workflows are used.

Database credentials are supplied through environment
variables.

Detailed schema documentation is maintained in:

[Database Design](../database/database-design.md).

## Infrastructure

Docker Compose currently manages PostgreSQL and Redis.

| Service | Image | Host binding | Container port |
|---|---|---|---|
| PostgreSQL | postgres:17 | 127.0.0.1:5433 | 5432 |
| Redis | redis:7-alpine | 127.0.0.1:6379 | 6379 |

### PostgreSQL

- Persistent volume: postgres_data.
- Environment-based database credentials.
- Database health check using pg_isready.
- Host access restricted to loopback.

### Redis

- Temporary rate-limit counters.
- Snapshot persistence disabled.
- Append-only persistence disabled.
- Health check using redis-cli ping.
- Host access restricted to loopback.

Redis rate-limit counters are lost after a restart
because persistence is disabled.

This behavior should be considered when preparing
production rate-limiting infrastructure.

### Development Architecture

```mermaid
flowchart TD
    Browser["Browser"] --> Angular["Angular :4200"]
    Angular --> API["FastAPI :8000"]
    API --> PostgreSQL["PostgreSQL :5433"]
    API --> Redis["Redis :6379"]
```

FastAPI and Angular currently run separately from
the infrastructure containers during development.

Full-stack containerization remains planned.

## Local Development

### Start Infrastructure

From the repository root:

```bash
docker compose up -d
docker compose ps
```

Configure the required environment variables before
starting the services.

### Install Backend Dependencies

From the backend directory, using an activated
Python virtual environment:

```bash
python -m pip install -r requirements.txt
```

### Database Migrations

After configuring the database connection:

```bash
alembic upgrade head
```

Ensure required default roles are seeded using
the existing role-seeding implementation.

### Start the Backend

From the backend directory:

```bash
python -m uvicorn app.main:app --reload
```

The conventional local development address is:

```text
http://localhost:8000
```

Actual application configuration determines the
database connection and allowed browser origins.

Never commit actual environment credentials,
passwords or JWT signing keys.

## Backend Testing

The backend uses Pytest and HTTPX.

The previously reported test baseline:

| Test suite | Passed |
|---|---:|
| Registration | 7 |
| Sessions | 12 |
| Role-based authorization | 7 |
| Refresh security | 3 |
| Rate limiting | 1 |
| Total | 30 |

To run the backend tests, activate the existing Python
environment and prepare the test configuration.

From the backend directory:

```bash
python -m pytest tests/*.py -v
```

The final regression run against the release baseline
remains pending.

Previously reported results do not guarantee that
future changes preserve the same behavior.

## Production Deployment

The following deployment work remains pending:

- Backend production Dockerfile.
- Full-stack Docker Compose deployment.
- Production environment configuration.
- Tracked .env.example without real secrets.
- Production database configuration.
- Secure secret management.
- HTTPS termination.
- Production CORS settings.
- Secure refresh cookie configuration.
- Database migration procedure.
- Health and readiness checks.
- Backend and frontend CI verification.
- Production dependency review.
- Release acceptance testing.

The current development configuration must not be
assumed to be production-ready.

## Security Standards

The project uses the following security references:

- OWASP Top 10.
- OWASP Application Security Verification Standard.
- OWASP Cheat Sheet Series.

Implemented controls include:

- Password hashing.
- Access token validation.
- Database-backed session validation.
- Refresh token rotation.
- Refresh token reuse detection.
- Server-side authorization.
- CSRF protection.
- Trusted-origin validation.
- Rate limiting.
- Restricted response schemas.

Security controls require verification through automated
tests, integration testing and security review.

The implementation does not claim formal OWASP
compliance or an independent security audit.

## Implementation Status

### Completed Implementation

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
- [x] Backend test baseline: 30 reported passing.

### Pending Verification and Deployment

- [ ] Final backend regression testing.
- [ ] Full-stack integration testing.
- [ ] Authentication lifecycle security verification.
- [ ] Administration API acceptance testing.
- [ ] Production environment configuration.
- [ ] Full-stack containerization.
- [ ] CI/CD verification.
- [ ] Production deployment validation.
- [ ] Final v1.0.0 release.

## Related Documentation

- [Frontend Architecture](frontend-architecture.md)
- [Database Design](../database/database-design.md)
- [Authentication](../security/authentication.md)
- [Authorization](../security/authorization.md)
- [Security Testing](../security/security-testing.md)
- [Project Roadmap](../../TODO.md)
