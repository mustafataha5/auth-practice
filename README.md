
# 🔐 Auth Practice

**A full-stack authentication and authorization reference application built with Angular, FastAPI, PostgreSQL, Redis, and Docker.**

Auth Practice explores secure authentication, role-based authorization, session management, and modern web application security, guided by OWASP recommendations.

The project aims to establish a reusable, maintainable authentication foundation for future full-stack applications.

> **Security update** — See [v1.0.1 operations and compatibility](docs/security/v1.0.1.md) and [published releases](https://github.com/mustafataha5/auth-practice/releases). Registration now returns a generic HTTP 202 acknowledgement. Install both images together.
>
> **Logout recovery** — A pending sign-out blocks automatic restoration and retries logout when the API recovers. This requires shared browser storage and Web Locks. See section 28 of [Security testing](docs/security/security-testing.md).
>
> **Backend API version:** 0.1.0
>
> **Last updated:** December 15, 2026

## Run the v1.0.1 demo

Use a fresh directory with Git, Bash, Docker Compose v2, OpenSSL and curl on Linux x86-64 or WSL2. No AWS account or GHCR login is required for public images.

```bash
git clone --branch v1.0.1 --depth 1 https://github.com/mustafataha5/auth-practice.git auth-demo
cd auth-demo
bash run-demo.sh
```

Open https://localhost:8443/login. The certificate is self-signed and generated on your machine. The script verifies HTTPS using that certificate. Use test credentials only. Stop with `bash run-demo.sh stop`. Data persists in the auth-demo project volume. Keep the local credentials with the volume. Do not run two demos or the source stack at the same time because port 8443 and the Docker subnet are shared.

The [demo overlay](compose.demo.yaml) pulls these Linux amd64 images. Migrations and the API share the same backend image.

- `ghcr.io/mustafataha5/auth-practice-backend:1.0.1`
- `ghcr.io/mustafataha5/auth-practice-frontend:1.0.1`

To build locally, compile from the source checkout with `bash verify-stack.sh` instead. See the local HTTPS section for shutdown instructions.

## 🎯 Project Objectives

- Understand authentication and authorization.
- Build secure registration, login, and logout workflows.
- Implement JWT access tokens and refresh token rotation.
- Implement secure session lifecycle management.
- Apply role-based access control (RBAC).
- Secure passwords using Argon2id.
- Protect frontend routes and backend API endpoints.
- Understand Angular HTTP interceptors, functional guards, Signals, and RxJS.
- Apply secure-by-design and defense-in-depth principles.
- Follow relevant OWASP security recommendations.
- Implement automated security and integration tests.
- Establish a reusable authentication architecture.
- Practice professional GitHub development workflows.

## 📊 Verification Status

The v1.0.1 candidate passed 82 backend and 543 Angular tests. The original v1.0.0 baseline follows.

On December 15, 543 Angular tests in 24 files and 78 backend tests in 11 files passed in separate runs. Browser checks are separate.

| Verification | Result |
|---|---|
| Backend automated tests | 78 passed |
| Frontend automated tests | 543 passed |
| Total automated tests | 621 recorded |
| Backend test files | 11 |
| Frontend test files | 24 |
| Backend test configuration | DEBUG=false |
| TypeScript application compilation | Passed |
| TypeScript test compilation | Passed |
| Angular production build | Passed |
| npm audit | 0 vulnerabilities reported |
| Full-stack integration testing | Reviewed |
| Docker demo security checks | Passed within tested scope |
| Hosted deployment | Outside v1 scope |

Backend corrections were completed through PR #14.

Frontend automated verification was completed and merged through PR #15.

The reported results establish the tested behavior at the
release checkpoint. External hosting is outside the tested scope.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular, TypeScript, Tailwind CSS |
| Frontend state | Angular Signals, RxJS |
| Backend | Python, FastAPI, Pydantic |
| ORM | SQLAlchemy 2.x |
| Database | PostgreSQL 17 |
| Rate limiting | Redis 7 |
| Database migrations | Alembic |
| Access tokens | JWT, PyJWT |
| Refresh tokens | HttpOnly cookies |
| Password security | Argon2id, pwdlib |
| Infrastructure | Docker, Docker Compose |
| Backend testing | Pytest, FastAPI TestClient, HTTPX |
| Frontend testing | Angular Testing Utilities, Vitest, jsdom |
| CI/CD | GitHub Actions |
| Project management | GitHub Projects |

## 🏗️ Architecture

The application separates frontend navigation and state
management from backend authentication, authorization,
business logic, and database access.

```mermaid
flowchart TD
    UI["Angular SPA"] -->|"REST / JWT / cookies"| API["FastAPI"]
    API -->|"SQLAlchemy"| DB[("PostgreSQL 17")]
    API -->|"Rate limiting"| Redis[("Redis 7")]
```

### Backend Responsibilities

- Credential validation.
- Password hashing and verification.
- JWT creation and validation.
- Refresh token lifecycle management.
- Session creation and revocation.
- Role-based authorization.
- Request validation.
- CSRF protection.
- Rate limiting.
- Database persistence.

### Frontend Responsibilities

- Authentication forms and user interaction.
- Authentication state management.
- Automatic access token refresh.
- Cross-tab session coordination.
- Authentication lifecycle management.
- Protected navigation.
- Role-aware user interfaces.
- Contextual error handling.
- Administration interfaces.

Backend authorization is enforced independently of frontend
navigation restrictions.

### Development Infrastructure

PostgreSQL and Redis currently run through Docker Compose.

| Service | Host binding | Container port |
|---|---|---|
| PostgreSQL | 127.0.0.1:5433 | 5432 |
| Redis | 127.0.0.1:6379 | 6379 |

PostgreSQL uses a persistent named volume.

Redis persistence is disabled because Redis currently stores
temporary rate-limit counters.

Both services include health checks.

FastAPI and Angular run separately during development.
The production images run together in the local HTTPS stack described below.

## 📁 Project Structure

Simplified repository layout:

```text
auth-practice/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── alembic/
│   ├── alembic.ini
│   ├── requirements-dev.txt
│   ├── requirements.txt
│   └── tests/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/
│   │   │   │   ├── models/
│   │   │   │   ├── services/
│   │   │   │   ├── stores/
│   │   │   │   ├── facades/
│   │   │   │   ├── guards/
│   │   │   │   ├── interceptors/
│   │   │   │   ├── utils/
│   │   │   │   └── validators/
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── profile/
│   │   │   │   └── admin/
│   │   │   │       ├── dashboard/
│   │   │   │       └── users/
│   │   │   ├── shared/
│   │   │   │   ├── layouts/
│   │   │   │   ├── components/
│   │   │   │   ├── config/
│   │   │   │   ├── models/
│   │   │   │   └── pages/
│   │   │   ├── app.config.ts
│   │   │   └── app.routes.ts
│   │   └── environments/
│   ├── angular.json
│   ├── openapi.json
│   ├── package.json
│   └── package-lock.json
├── docs/
│   ├── architecture/
│   ├── database/
│   └── security/
├── imgs/
├── compose.yaml
├── .gitignore
├── TODO.md
└── README.md
```

## 🔑 Features

### Backend Authentication

- User registration and email normalization.
- Login and logout.
- Argon2id password hashing with parameter upgrades on successful login.
- Registration accepts 15–128 Unicode code points and checks a small local blocklist.
- Redis limits refresh to 30 requests per peer IP per 60 seconds.
- Short-lived JWT access tokens.
- Refresh token rotation.
- Refresh token reuse detection.
- Concurrent refresh handling.
- Session creation and revocation.
- Current-user and current-role endpoints.
- Immediate session revocation enforcement on protected requests.
- Generic invalid-credential responses.
- Login timing protection through a dummy password hash.

### Backend Authorization

- User and Admin application roles.
- Server-side RBAC enforcement.
- Protected API endpoints.
- Read-only administration statistics.
- Read-only administration user listing.
- Role revocation enforcement.
- Least-privilege access control.

### Backend Request Security

- Request schema validation.
- All four authentication POSTs require X-CSRF-Intent: 1 and a trusted Origin or Referer.
- Trusted-origin validation.
- CORS configuration.
- Redis-backed rate limiting.
- Refresh token cookie protection.

### Frontend Authentication Core

- Angular environment configuration.
- Typed API models.
- Authentication and administration HTTP services.
- Signal-based authentication state.
- Centralized authentication facade.
- Authentication interceptor.
- Refresh interceptor.
- Coordinated automatic token refresh.
- Authentication lifecycle management.
- Startup session restoration.
- Cross-tab session coordination.
- Authentication race protection.
- Request timeouts.
- In-memory access token management.

### Frontend Routing and Authorization

- Functional authentication guard.
- Functional guest guard.
- Functional role guard.
- Authentication readiness handling.
- Protected routes.
- Guest-only routes.
- Allowlisted internal return URLs.
- Role-based navigation visibility.
- Lazy-loaded application routes.

### Dynamic Error Pages

| Category | Supported status codes |
|---|---|
| Client errors | 400, 401, 403, 404, 405, 408, 409, 422, 429 |
| Server errors | 500, 502, 503, 504 |

A reusable standalone error component uses route data,
Signals, computed state, OnPush change detection,
and Tailwind CSS.

Error routes are generated from the supported codes.
Unmatched routes display the 404 interface.

API failures are handled contextually where appropriate.

The global HTTP error interceptor propagates errors and
restricts development logging to the request method and
HTTP response status.

### Application Layout and Navigation

- Responsive authenticated application shell.
- Reusable header and sidebar.
- Inline layout footer.
- Collapsible desktop sidebar (256px / 72px).
- Mobile sidebar with backdrop and dismissal controls.
- Persistent non-sensitive sidebar preference.
- Role-based navigation visibility.
- Active route highlighting.
- Dynamic page titles.
- Dependency-free reusable SVG icons.
- Account dropdown.
- Secure logout orchestration through AuthFacade.
- Logout failure notification.
- Session-expiration redirection.
- Cross-tab logout handling.
- Keyboard accessibility.
- Reduced-motion support.

### Authentication UI

- Guest-only reactive login and registration forms.
- Email validation.
- Password length validation.
- Password confirmation validation.
- Password visibility controls.
- Password length feedback.
- Contextual error handling.
- Submission and loading states.
- Duplicate submission prevention.
- Safe return URL handling.
- Registration success state.
- Navigation to login after registration.

Password length feedback is a UI indicator and does not
establish actual password strength.

### Protected Workspace and Administration

| Route | Required access | Functionality |
|---|---|---|
| /dashboard | Authenticated | Account details, session status, creation date, roles and quick links |
| /profile | Authenticated | Read-only account details and roles |
| /admin | Admin | Total, active and administrator user statistics |
| /admin/users | Admin | Read-only user listing with offset pagination and page-local filtering |

Administration pages use typed API services, loading and error
states, request timeouts, and lifecycle-aware subscription cleanup.

Backend role names are normalized in the frontend
authentication store.

Admin routes require authentication and the admin role.
FastAPI independently enforces permissions on every
protected administration endpoint.

All planned v1 frontend pages are implemented.

Administration acceptance results are recorded in security-testing.md.

## 🔐 Backend Corrections

Completed on December 12, 2026.

### Dependency Corrections

The backend dependency manifest explicitly declares:

```text
PyJWT==2.15.1
redis==7.4.1
```

This resolves the missing runtime dependency declarations.

Clean installation, dependency consistency, database migration,
and database and Redis connectivity were checked during
development verification.

### HTTPS Test Configuration

The backend TestClient uses an HTTPS base URL.

This allows automated tests to exercise the production
Secure refresh cookie configuration with DEBUG=false.

Application cookie security settings remain unchanged.

### Login Timing Protection

Password verification is performed once for every login
attempt reaching the credential verification service.

Unknown accounts use a dummy password hash generated
once per process.

Inactive accounts and incorrect credentials also perform
password verification before being rejected.

Rejected logins:

- Return a generic HTTP 401 response.
- Perform one password verification.
- Issue no refresh cookie.
- Create no authenticated session.

Three dedicated regression tests verify these properties.

The mitigation reduces potential timing-based account
enumeration. Identical response times across all login
scenarios have not been established.

## 🔌 API Reference

API base path: `/api/v1`

| Method | Endpoint | Required access |
|---|---|---|
| POST | /auth/register | Public + CSRF checks |
| POST | /auth/login | Public + CSRF checks |
| POST | /auth/refresh | Refresh cookie + CSRF checks |
| POST | /auth/logout | Refresh cookie + CSRF checks |
| GET | /auth/me | Bearer access token |
| GET | /users/me/roles | Bearer access token |
| GET | /admin/users | Admin |
| GET | /admin/stats | Admin |

### Health Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Application health |
| GET | /health/db | Internal app only |

Registration returns a user object.

Login and refresh return an access token and its expiration
duration.

User roles are retrieved separately.

Administration user listing supports `limit` and `offset`
parameters.

User editing and role assignment are outside the current
v1 API scope.

### API Documentation

- Interactive Swagger UI: `/docs`
- OpenAPI specification: `/openapi.json`
- Exported frontend contract: `frontend/openapi.json`

Only DEBUG=true enables Swagger UI, ReDoc (/redoc) and OpenAPI.
Keep DEBUG=false in production. For optional local database checks run
    python -m uvicorn app.main:internal_app --host 127.0.0.1 --port 8001
from backend. Never publish or proxy this port.

## 🛡️ Security

The project uses OWASP Top 10, OWASP ASVS, and the OWASP
Cheat Sheet Series as security references.

### Authentication Security

- Argon2id password hashing.
- Short-lived JWT access tokens.
- JWT signature and claim validation.
- Dummy password verification for unknown accounts.
- Generic invalid-credential responses.
- No session creation for rejected credentials.

### Session Security

- Refresh tokens stored as hashes in the database.
- HttpOnly refresh token cookies.
- Secure refresh cookies when DEBUG=false.
- SameSite=Lax refresh cookies.
- Refresh token rotation.
- Consumed-token history.
- Refresh token reuse detection.
- Database-level synchronization during rotation.
- Session revocation enforcement.
- Automatic access token refresh.
- Cross-tab refresh coordination.

### Request Security

- CSRF intent header and trusted-origin validation.
- CORS restrictions.
- Server-side request validation.
- Redis-backed rate limiting.
- Backend role enforcement.
- Safe return URL validation.
- Restricted HTTP error logging.

### Frontend Credential Handling

Access tokens are retained in memory.

Refresh tokens are managed through HttpOnly cookies.

Non-sensitive session revision identifiers and UI preferences
may be stored locally.

Cross-tab coordination uses Web Locks, BroadcastChannel,
and storage events.

### Security Verification Limitations

- Automated tests cover specified implementation behavior.
- Real browser session coordination requires integration testing.
- Production HTTPS and cookie settings require deployment verification.
- Login timing protection does not establish constant-time responses.
- Dependency audit results reflect the dependency state at execution.
- A zero-vulnerability npm audit result does not establish complete
  application security.
- CI runs pip-audit on runtime requirements and npm audit on the frontend lockfile.

Passing automated tests does not establish OWASP compliance
or constitute an independent security audit.

## 🗄️ Database Design

| Entity | Responsibility |
|---|---|
| Users | User accounts and password hashes |
| Roles | Application roles |
| User Roles | User-to-role associations |
| Refresh Sessions | Session lifecycle, rotation and revocation |
| Refresh Token History | Consumed-token history and replay detection |

Database schema changes are managed using Alembic migrations.

PostgreSQL provides relational integrity and transaction
support for authentication and session-management operations.

Refresh token rotation uses row-level locking to coordinate
concurrent requests for the same session.

See the [Database Design](docs/database/database-design.md)
documentation for detailed schema information.

## 🧪 Backend Testing

Latest reported results: December 14, 2026.

**78 passed in 6.92 seconds with DEBUG=false.**

| Test suite | Passed |
|---|---:|
| Login and registration CSRF | 13 |
| API exposure | 4 |
| Login rejection | 3 |
| Rate limiting | 1 |
| Role-based authorization | 7 |
| Refresh security | 3 |
| Registration | 7 |
| Session management | 12 |
| Security hardening | 14 |
| Auth boundaries | 13 |
| Alembic upgrade | 1 |
| **Total** | **78** |

### Backend Test Files

```text
backend/tests/
├── conftest.py
├── test_api_exposure.py
├── test_auth_boundaries.py
├── test_auth_csrf.py
├── test_login_rejection.py
├── test_migrations.py
├── test_rate_limit.py
├── test_rbac.py
├── test_refresh_security.py
├── test_registration.py
├── test_security_hardening.py
└── test_sessions.py
```

### Backend Test Coverage

- Registration and input validation.
- Email normalization.
- Duplicate email handling.
- Login success and failure.
- Unknown and inactive account rejection.
- Password verification call count.
- JWT validation.
- Protected API access.
- Refresh token rotation.
- Refresh token replay detection.
- Concurrent refresh requests.
- Logout and session revocation.
- Role-based authorization.
- Role revocation.
- CSRF protection.
- Trusted-origin validation.
- Rate limiting.

### Running Backend Tests

Prepare the Python environment, PostgreSQL test database,
Redis, and application configuration.

The test infrastructure uses a dedicated PostgreSQL database
named `auth_test_db`.

The API fixtures still use SQLAlchemy metadata in auth_test_db.
test_migrations.py uses a separate empty auth_migration_<uuid> database.
The local test role needs CREATEDB. Alembic upgrades to head, then the test
checks tables, primary keys and Alembic model differences including types
and server defaults. Cleanup drops only the database created by this test.
Existing data upgrades, downgrade behavior and role seeding remain separate.

Never configure test execution against a production database.

From the backend directory:

```bash
DEBUG=false python -m pytest tests/ -v
```

The HTTPS TestClient configuration supports verification
of Secure refresh cookies with DEBUG=false.

## 🧪 Frontend Testing

Frontend automated verification was completed on
December 12, 2026, and merged through PR #15.

### Latest Results

- Test files: 24 passed.
- Tests: 543 passed.
- Failed tests: 0.
- Execution time: 4.60 seconds.
- TypeScript application compilation: Passed.
- TypeScript test compilation: Passed.
- Angular production build: Passed.
- December 12 npm audit: 0 vulnerabilities reported.

### Frontend Test Coverage

| Area | Verified behavior |
|---|---|
| AuthStore | Authentication state and role normalization |
| AuthService | Authentication API requests |
| AdminService | Administration API requests |
| AuthFacade | Authentication orchestration |
| AuthLifecycleService | Authentication lifecycle and race protection |
| TokenRefreshService | Refresh coordination and request deduplication |
| AuthTabService | Cross-tab session coordination and exclusive locking |
| AuthInterceptor | Access token attachment and API destination validation |
| RefreshInterceptor | Refresh eligibility and retry behavior |
| Route guards | Authentication, guest access, roles and readiness |
| Return URL utility | Internal allowlist and unsafe redirect rejection |
| Global error interceptor | Error propagation and restricted logging |
| Login page | Validation, submission, errors and redirects |
| Registration page | Validation, password feedback and submission |
| Application layout | Logout, concurrency and failure handling |
| Sidebar | Role-based navigation and dynamic role changes |
| Other components | Baseline component verification |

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

Step 22 added 224 net new frontend tests.

### Running Frontend Tests

From the frontend directory:

```bash
npm test -- --watch=false
```

### TypeScript Verification

Check application compilation:

```bash
npx tsc --noEmit -p tsconfig.app.json
```

Check test compilation:

```bash
npx tsc --noEmit -p tsconfig.spec.json
```

### Dependency Audit

```bash
npm audit
```

The latest reported audit found zero vulnerabilities
on December 14, 2026.

## 📦 Production Build

Generate the Angular production build from the
frontend directory:

```bash
npm run build -- --configuration production
```

### Latest Production Build Results

Reported on December 14, 2026.

| Bundle | Raw size | Estimated transfer size |
|---|---:|---:|
| Main JavaScript | 311.23 kB | 83.97 kB |
| Styles | 26.83 kB | 5.05 kB |
| **Initial total** | **338.06 kB** | **89.02 kB** |

Build generation completed in 3.592 seconds.

### Lazy-Loaded Feature Bundles

| Feature | Raw size | Estimated transfer size |
|---|---:|---:|
| Application layout | 19.52 kB | 5.11 kB |
| Registration | 13.02 kB | 3.78 kB |
| Login | 10.83 kB | 3.54 kB |
| Administration users | 6.72 kB | 2.21 kB |
| Dashboard chunk 1 | 6.15 kB | 1.80 kB |
| Dashboard chunk 2 | 4.16 kB | 1.46 kB |
| Profile | 3.81 kB | 1.41 kB |
| Dynamic error page | 3.76 kB | 1.33 kB |

Shared and supporting lazy chunks are omitted from
the feature table.

Build artifacts are generated under:

```text
frontend/dist/frontend/
```

Nginx and the production containers have passed local HTTPS checks. Verify the external origin separately.

## 🚀 Local Development

### Prerequisites

- Git.
- Python 3.12.
- A Node.js version compatible with the project's Angular version.
- npm.
- Docker.
- Docker Compose.

### 1. Clone the Repository

```bash
git clone https://github.com/mustafataha5/auth-practice.git
cd auth-practice
```

### 2. Environment Configuration

Copy .env.example to .env only for a new setup. Set POSTGRES_PASSWORD
and JWT_SECRET_KEY to independent random values. Generate each with
python -c "import secrets; print(secrets.token_hex(32))".
Keep .env private. Use DEBUG=true only for local HTTP development.
Production requires HTTPS, DEBUG=false and explicit HTTPS origins.
Use requirements.txt for runtime and requirements-dev.txt for tests.

### 3. Start PostgreSQL and Redis

From the repository root:

```bash
docker compose up -d
docker compose ps
```

Verify that both services are running and healthy.

### 4. Prepare the Backend

```bash
cd backend

python -m venv .venv
source .venv/bin/activate

python -m pip install -r requirements-dev.txt
python -m pip check
```

### 5. Apply Database Migrations

From the backend directory:

```bash
python -m alembic upgrade head
```

Prepare the required application roles according to the
project's database initialization procedure.

Review the database design and backend architecture
documentation before modifying application roles manually.

### 6. Start FastAPI

```bash
python -m uvicorn app.main:app --reload --port 8000
```

Development endpoints:

| Resource | URL |
|---|---|
| FastAPI | http://localhost:8000 |
| Swagger UI (DEBUG=true) | http://localhost:8000/docs |
| Application health | http://localhost:8000/health |
| Optional internal database health | http://127.0.0.1:8001/health/db |

### 7. Start Angular

In a separate terminal, from the repository root:

```bash
cd frontend

npm ci
npm start
```

Angular development URL:

```text
http://localhost:4200
```

The frontend development environment must use the correct
backend API URL.

The backend trusted origins and CORS configuration must
match the development frontend origin.

### 8. Stop Development Services

Stop the Angular and FastAPI development processes
when they are no longer required.

From the repository root:

```bash
docker compose down
```

The PostgreSQL named volume preserves database data
between normal container shutdowns.

## 📖 Technical Documentation

### Architecture

- [Backend Architecture](docs/architecture/backend-architecture.md)
- [Frontend Architecture](docs/architecture/frontend-architecture.md)

### Database

- [Database Design](docs/database/database-design.md)

### Security

- [Authentication and Session Management](docs/security/authentication.md)
- [Role-Based Authorization](docs/security/authorization.md)
- [Security Testing](docs/security/security-testing.md)

### Development Roadmap

- [V1.0.0 Roadmap and TODO List](TODO.md)

## 🗺️ Development Roadmap

| Phase | Status |
|---|---|
| Project setup | Completed |
| Database and architecture | Implemented |
| Backend authentication | Implemented |
| Backend authorization and security | Implemented |
| Angular authentication core | Implemented |
| Angular guards and error pages | Implemented |
| Authentication UI | Implemented and behavior-tested |
| Step 16 — Application layout | Implemented |
| Step 17 — User dashboard | Implemented |
| Step 18 — Profile page | Implemented |
| Step 19 — Admin dashboard | Implemented |
| Step 20 — Admin users | Implemented |
| Step 21 — Documentation | Completed |
| Phase A — Backend corrections | Completed |
| Step 22 — Frontend verification | Completed through PR #15 |
| Documentation synchronization | v1 release recorded |
| Step 23 — Full-stack integration | Reviewed |
| Step 24 — Security verification | Application review complete |
| Step 25 — Deployment preparation | Local stack passed, GHCR delivery gated |
| Step 26 — CI/CD | All six release jobs passed |
| Step 27 — Final release | v1.0.0 published |

### v1.0.0 release evidence

The [release run 49537381887](https://github.com/mustafataha5/auth-practice/actions/runs/49537381887) verified both Linux amd64 images in a fresh Docker project. External hosting is deferred.

| Image | Published digest |
|---|---|
| Backend | `sha256:ebd71d615fab37332113129535fef779b7489e613ed9a707eb06c3bfbf78de91` |
| Frontend | `sha256:7c51c2272b81396b16432624c254f6b760d173f540b7bbb5a6f6e647082bcb32` |

See [TODO.md](TODO.md) for the detailed release checklist.

## 🔮 Future Versions

The following features are outside the current v1 scope:

- Profile editing.
- Password change and recovery.
- Email verification.
- Multi-factor authentication.
- User administration write operations.
- Role assignment management.
- OAuth and OpenID Connect integration.
- Advanced security monitoring.
- Audit logging.

Future features should not delay v1.0.0 unless required
to resolve a release-blocking security or correctness issue.

## 📋 Project Management

Development uses GitHub Projects and a Kanban workflow.

[View GitHub Project — Auth Practice Development](https://github.com/users/mustafataha5/projects/6)

```text
Backlog → Ready → In Progress → In Review → Done
```

### Development Principles

- Secure by design.
- Defense in depth.
- Least-privilege access control.
- Backend authorization enforcement.
- Separation of concerns.
- Maintainability and correctness.
- Avoid unnecessary dependencies.
- Maintain synchronized documentation.
- Distinguish implemented features from verified behavior.

### Git Workflow

Use dedicated branches for features, fixes, tests,
and documentation.

Branch naming examples:

```text
feat/angular-authentication
feat/angular-route-guards
feat/angular-auth-pages
feat/angular-dashboard
feat/angular-admin
fix/backend-dependencies
fix/backend-https-testing
fix/login-timing-protection
test/frontend-verification-final
docs/v1-verification-checkpoint
chore/docker-deployment
```

Follow Conventional Commits.

Review changes and verification results through pull
requests before merging into main.

## 📚 Learning Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Angular Documentation](https://angular.dev/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [SQLAlchemy Documentation](https://docs.sqlalchemy.org/)
- [Redis Documentation](https://redis.io/docs/)
- [Alembic Documentation](https://alembic.sqlalchemy.org/)
- [Pytest Documentation](https://docs.pytest.org/)
- [Vitest Documentation](https://vitest.dev/)
- [Docker Documentation](https://docs.docker.com/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [GitHub Projects Documentation](https://docs.github.com/en/issues/planning-and-tracking-with-projects)

## 👨‍💻 Author

**Mustafa Taha**

Full-Stack Developer | Data & AI Engineer

GitHub: [@mustafataha5](https://github.com/mustafataha5)

---

**Auth Practice — Building a reusable and secure full-stack authentication foundation through practical implementation.**

## Local HTTPS deployment rehearsal

Run `bash verify-stack.sh` from the repository root with Docker Compose v2,
OpenSSL and curl. Open https://localhost:8443/login. The self-signed
certificate is for local testing only. Keep .env.stack and .env.tls private.
The stack uses 172.30.56.0/24, a separate database volume and a fixed
trusted proxy address. Keep .env.stack for subsequent starts.
Stop with `docker compose --env-file .env.stack -f compose.stack.yaml down`.
Use a trusted certificate and the actual origin before external deployment.

### Docker verification — December 14, 2026

The local HTTPS deployment was verified using Docker Compose
on WSL2.

| Verification | Result |
|---|---|
| FastAPI container | Passed |
| Angular and Nginx container | Passed |
| PostgreSQL 17 | Passed |
| Redis 7 | Passed |
| Alembic migrations | Passed |
| Default USER role initialization | Passed |
| HTTPS smoke test | Passed |
| Unauthorized API rejection | Passed |
| Database persistence | Passed |
| Container recreation | Passed |

The trusted Nginx address is excluded from Docker's
dynamic IP allocation range.

### Deployment commands

Build and verify:

```bash
bash verify-stack.sh
```

## Release verification

[GitHub Actions](.github/workflows/ci.yml) checks pull requests into main and pushes to main. The backend job uses disposable PostgreSQL 17 and Redis 7 services. Alembic upgrades a separate database before pytest creates and drops tables in auth_test_db. Never point the tests at production.

The frontend job checks both TypeScript configurations, Angular tests, the optimized build and npm audit. The stack job builds both images and runs [Chrome acceptance](ci/browser_acceptance.py) against the local certificate. The test creates a random user and grants ADMIN only inside the disposable runner database. Do not run it on a persistent stack.

### External deployment checklist

For a separate public Ubuntu test instance, see [Public IPv4 demo](docs/public-demo.md). The public deployment script is available on main after v1.0.0. The local demo remains loopback-only.

1. Record the reviewed commit and previous image digests. Verify the database backup and recovery procedure before migration.
2. Configure a trusted certificate for the public hostname. Restrict trusted proxy addresses to the actual ingress. Keep PostgreSQL, Redis and the API private. Replace the localhost origin in the deployment configuration and verify the effective CSRF allowlist.
3. Supply independent credentials through the deployment secret store. Verify DEBUG is false. Keep secrets, cookies and tokens out of logs.
4. Run migrations once, verify the schema and default roles, then check health, the login page and unauthenticated rejection at the public origin. Check Secure, HttpOnly, SameSite and cookie path in an authorized test session.
5. Verify restoration, refresh, logout, role denial and client IP attribution. Record the commit and sanitized results. If checks fail, stop publication and restore compatible images. Review schema compatibility before any database rollback.

### Publication gate

The v1 distribution merge runs the release path once. Future pushes and PRs run verification only. A maintainer can explicitly select publish on main in Release verification before the tag exists.

Three read-only checks precede the package job. It builds frontend and backend images with revision labels, then pushes version 1.0.1. New personal packages may initially be private. In each package's settings, confirm public visibility for the intended demo images. This change is permanent. Re-run failed jobs on the same commit after changing visibility.

A fresh runner uses an empty Docker credential directory, runs the demo, matches both image digests and source revisions, and repeats Chrome acceptance. Only then can the release job create the v1.0.0 tag and publish release notes. If tagging succeeded but release creation failed, verify the existing tag and complete publication for that tag after review. Never move the tag to retry.
