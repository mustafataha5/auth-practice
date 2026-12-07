# Backend architecture

**Status:** Implemented; 30 backend tests reported passing. API version 0.1.0.

## Components

- FastAPI: REST endpoints, authentication and server-side authorization.
- Pydantic: request and response validation.
- SQLAlchemy 2.x: database access; Alembic: schema migrations.
- PostgreSQL 17: persistent users, roles and refresh sessions.
- Argon2id: password hashing.
- Redis 7: rate-limit counters.
- Pytest and HTTPX: automated backend tests.

```mermaid
flowchart TD
    Angular[Angular SPA] --> API[FastAPI]
    API --> Auth[Authentication and RBAC]
    Auth --> DB[(PostgreSQL)]
    API --> Redis[(Redis)]
```

## API contract

All authentication and administration endpoints use the prefix `/api/v1`.

| Method | Path | Access | Success response |
|---|---|---|---|
| POST | /auth/register | Public | 201 UserResponse |
| POST | /auth/login | Public | 200 TokenResponse + refresh cookie |
| POST | /auth/refresh | Refresh cookie, CSRF and origin checks | 200 TokenResponse + rotated cookie |
| POST | /auth/logout | Refresh cookie, CSRF and origin checks | 200 LogoutResponse |
| GET | /auth/me | Bearer | UserResponse |
| GET | /users/me/roles | Bearer | UserRolesResponse |
| GET | /admin/users | Admin | AdminUserResponse[] |
| GET | /admin/stats | Admin | AdminStatsResponse |

Health endpoints outside the prefix: GET /health and GET /health/db. Admin users supports limit (default 50) and offset (default 0).

## Infrastructure

Docker Compose runs PostgreSQL on 127.0.0.1:5433 (container 5432) and Redis on 127.0.0.1:6379. PostgreSQL uses postgres_data; Redis persistence is disabled. Both services have health checks. FastAPI and Angular run separately in development. Full-stack containerization is planned.

Database credentials are supplied through environment variables. Never commit actual credentials or signing keys.

## Development verification

From the repository root, start infrastructure using `docker compose up -d`. From backend, activate the existing virtual environment and run `python -m pytest tests/*.py -v`. Consult backend configuration for migration and server startup commands.

See [frontend architecture](frontend-architecture.md), [database design](../database/database-design.md) and [security tests](../security/security-testing.md).
