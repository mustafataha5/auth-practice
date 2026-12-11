# 🔐 Auth Practice

**A full-stack authentication and authorization learning project built with Angular, FastAPI, PostgreSQL, Redis, and Docker.**

Auth Practice explores secure authentication, role-based authorization, and modern web application security, guided by OWASP recommendations. The goal is to build a reusable authentication reference implementation before integrating similar features into larger applications.

> **Project Status:** 🚧 Target v1.0.0 — Backend and planned v1 frontend pages implemented through PR #9 | Integration testing, deployment and release pending
>
> **Backend API version:** 0.1.0
>
> **Last updated:** December 9, 2026

## 🎯 Project Objectives

- Understand authentication vs. authorization.
- Build secure registration, login, and logout workflows.
- Implement JWT access tokens and refresh token rotation.
- Apply role-based access control (RBAC).
- Secure passwords using Argon2.
- Protect frontend routes and backend API endpoints.
- Understand Angular HTTP interceptors, route guards, Signals, and RxJS.
- Practice OWASP security recommendations.
- Implement automated security and integration tests.
- Practice professional GitHub workflows using Issues, Projects, and Pull Requests.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular, TypeScript, Tailwind CSS |
| Frontend state | Angular Signals, RxJS |
| Backend | Python, FastAPI, Pydantic |
| ORM | SQLAlchemy 2.x |
| Database | PostgreSQL 17 |
| Rate limiting | Redis 7 |
| Migrations | Alembic |
| Authentication | JWT Bearer tokens, HttpOnly refresh cookies |
| Password Security | Argon2id |
| Infrastructure | Docker, Docker Compose |
| Backend Testing | Pytest, HTTPX |
| Frontend Testing | Angular Testing Utilities (core test files exist; integration pending) |
| CI/CD | GitHub Actions (planned) |
| Project Management | GitHub Projects |

## 🏗️ Architecture

The application separates frontend navigation and state from backend authentication, authorization, and data access.

```mermaid
flowchart TD
    UI["Angular SPA"] -->|"REST / JWT / cookies"| API["FastAPI"]
    API -->|"SQLAlchemy"| DB[("PostgreSQL 17")]
    API -->|"Rate limiting"| Redis[("Redis 7")]
```

PostgreSQL and Redis currently run through Docker Compose.

| Service | Host binding | Container port |
|---|---|---|
| PostgreSQL | 127.0.0.1:5433 | 5432 |
| Redis | 127.0.0.1:6379 | 6379 |

PostgreSQL uses a persistent volume. Redis persistence is disabled for temporary rate-limit counters. FastAPI and Angular run separately during development; full-stack containerization is planned.

## 📁 Project Structure

Simplified repository layout:

```text
auth-practice/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── alembic/
│   └── tests/
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── core/
│       │   │   ├── models/
│       │   │   ├── services/
│       │   │   ├── stores/
│       │   │   ├── facades/
│       │   │   ├── guards/
│       │   │   ├── interceptors/
│       │   │   └── utils/
│       │   ├── features/
│       │   │   ├── auth/
│       │   │   ├── dashboard/
│       │   │   ├── profile/
│       │   │   └── admin/
│       │   │       ├── dashboard/
│       │   │       └── users/
│       │   ├── shared/
│       │   │   ├── layouts/app-layout/
│       │   │   ├── components/
│       │   │   ├── config/
│       │   │   ├── models/
│       │   │   └── pages/error-page/
│       │   ├── app.config.ts
│       │   └── app.routes.ts
│       └── environments/
├── docs/
├── compose.yaml
├── .gitignore
├── TODO.md
└── README.md
```

The directory structure may evolve during implementation.

## 🔑 Features

### Backend — Implemented

- User registration and email normalization
- Login and logout
- Argon2 password hashing
- Short-lived JWT access tokens
- Refresh token rotation and reuse detection
- Concurrent refresh handling
- Session revocation
- Current-user and current-role endpoints
- User and Admin roles with backend RBAC enforcement
- Read-only admin user listing and statistics
- CSRF protection and trusted-origin validation
- Redis-backed rate limiting

### Frontend — Authentication Core and Routing

- Angular environment configuration and typed API models
- Authentication and administration HTTP services
- Signal-based authentication state
- Centralized authentication facade
- Authentication and refresh interceptors
- Coordinated automatic token refresh
- Session lifecycle management
- Startup session restoration
- Cross-tab session coordination
- Authentication race protection and request timeouts
- Functional authentication, guest and role guards that wait for session readiness
- Allowlisted internal return URLs
- Global HTTP error interceptor with non-sensitive development logging
- Configuration-driven, lazy-loaded error pages with error-specific icons, themes, messages and actions

The authentication foundation previously passed TypeScript compilation and an Angular production build (December 7, 2026). On December 9, the developer reported successful builds and manual authentication, RBAC and responsive layout checks. A fresh build and complete acceptance run against the merged PR #9 baseline remain pending.

### Dynamic Error Pages

| Category | Supported status codes |
|---|---|
| Client errors | 400, 401, 403, 404, 405, 408, 409, 422, 429 |
| Server errors | 500, 502, 503, 504 |

One reusable standalone component uses route data, Signals, computed state, OnPush change detection and Tailwind CSS. Error routes are generated from the supported codes; unmatched routes display the 404 interface. API failures remain contextual rather than automatically redirecting to full-page errors.


### Application Layout and Navigation

- Responsive authenticated application shell.
- Reusable header and sidebar, with an inline layout footer.
- Collapsible desktop sidebar (256px / 72px).
- Mobile sidebar with backdrop and dismissal controls.
- Persistent non-sensitive sidebar preference.
- Role-based navigation visibility.
- Active route highlighting.
- Dynamic page titles.
- Dependency-free, reusable SVG icons.
- Account dropdown with user information and roles.
- Secure logout orchestration through AuthFacade.
- Logout failure notification.
- Session-expiration and cross-tab logout redirection.
- Keyboard accessibility and reduced-motion support.
- Lazy-loaded protected dashboard route.
 
 
### Authentication UI — Implemented

- Guest-only reactive login and registration forms.
- Password confirmation and length validation during registration.
- Contextual errors, submission state and safe return URL handling.
- Registration success state with navigation to login.

### Protected Workspace and Administration — Implemented

| Route | Access | Functionality |
|---|---|---|
| `/dashboard` | Authenticated | Account and session status, creation date, roles and quick links |
| `/profile` | Authenticated | Read-only account details and roles |
| `/admin` | Admin | Total, active and administrator user statistics |
| `/admin/users` | Admin | Read-only user listing with offset pagination and page-local email/status filters |

- Workspace and administration links are enabled in the navigation configuration.
- Admin pages use typed API services, loading/error states, request timeouts and lifecycle-aware subscription cleanup.
- Backend role names are normalized in the frontend authentication store.
- Admin routes require both authentication and the admin role; backend endpoints independently enforce authorization.

These pages are implemented and merged into main through PR #9. Their complete integration and security acceptance tests remain pending.

### Remaining v1.0.0 Work

- Verify the merged frontend with unit tests, TypeScript compilation and a production build.
- Complete full-stack browser integration and security acceptance testing.
- Prepare full-stack containerization, deployment configuration and CI checks.
- Resolve release-blocking findings before tagging v1.0.0.

Profile editing, user mutation and role assignment are outside the current v1 scope.

## 🔌 API Reference

API base path: `/api/v1`

| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| POST | /auth/refresh | Refresh cookie + CSRF checks |
| POST | /auth/logout | Refresh cookie + CSRF checks |
| GET | /auth/me | Bearer token |
| GET | /users/me/roles | Bearer token |
| GET | /admin/users | Admin |
| GET | /admin/stats | Admin |

Health endpoints: `GET /health` and `GET /health/db`.

Registration returns a user object; login and refresh return an access token and expiration duration. User roles are retrieved separately. Admin listing supports `limit` and `offset` parameters. User editing and role assignment are outside the current API scope.

Interactive API documentation is available at `/docs` if enabled; the OpenAPI contract is available at `/openapi.json`.

## 🛡️ Security

- Argon2 password hashing and short-lived JWTs
- Refresh token cookies, rotation, reuse detection, and revocation
- CSRF intent header and trusted-origin checks
- Server-side validation and role enforcement
- Rate limiting and least-privilege authorization
- Keep real credentials and secrets out of Git

The SPA keeps access tokens in memory and leaves refresh tokens under browser-managed HttpOnly cookies. Refresh requests must be coordinated to avoid unintended reuse detection. Production cookie attributes, CORS, and HTTPS configuration require integration verification.

> Angular route guards improve navigation and user experience; FastAPI remains responsible for enforcing authorization. OWASP Top 10, ASVS and Cheat Sheet Series serve as security references. Passing automated tests does not establish OWASP compliance or constitute an independent security audit.

## 🗄️ Database Design

| Entity | Responsibility |
|---|---|
| Users | User accounts and password hashes |
| Roles | Application roles |
| User Roles | User-to-role associations |
| Refresh Tokens | Sessions, rotation, and revocation |
| Refresh Token History | Consumed-token history and reuse detection |

The ERD and security documentation are maintained as the project evolves.

## 🧪 Backend Testing

Latest reported run: **30 passed in 3.52 seconds**.

| Test suite | Passed |
|---|---:|
| Registration | 7 |
| Sessions | 12 |
| RBAC | 7 |
| Refresh security | 3 |
| Rate limiting | 1 |
| **Total** | **30** |

From the backend directory with dependencies and test configuration prepared:

```bash
python -m pytest tests/*.py -v
```

## 🧪 Frontend Verification


Run from the frontend directory:

    npm test -- --watch=false

Latest verified results (December 11, 2026):

- Test files: 20 passed
- Tests: 298 passed
- Failed tests: 0
- Execution time: 3.67 seconds

Frontend tests cover authentication state management,
authentication services, token refresh, lifecycle coordination,
authentication facade, HTTP interceptors, API URL validation
and baseline component behavior.

### Verification Status

Frontend verification remains in progress.

Full-stack integration testing, browser security verification
and production deployment verification remain pending.

Passing automated tests do not constitute an independent
security audit or formal OWASP compliance certification.


## 🚀 Local Development

Configure local environment variables for Docker Compose and the backend. A tracked .env.example is not yet present; consult the current application settings. Do not commit real credentials.

Start PostgreSQL and Redis from the repository root:

```bash
docker compose up -d
docker compose ps
```

Start FastAPI from the backend directory using the project's configured Python environment. For Angular, once dependencies are installed:

```bash
cd frontend
npm install
ng serve
```

Proposed local origins: Angular at `http://localhost:4200` and FastAPI at `http://localhost:8000`. Use the configured trusted origins and cookie settings.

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

## 🗺️ Development Roadmap

| Phase | Status |
|---|---|
| Project Setup | Completed |
| Database & Architecture | Implemented |
| Backend Authentication | Completed |
| Backend Authorization & Security | Completed |
| Angular Authentication Core | Implemented |
| Angular Guards & Error Pages | Implemented; full acceptance verification pending |
| Angular Authentication UI | Implemented; manual checks reported |
| Application Layout (Step 16) | Implemented and merged in PR #7; responsive checks reported |
| Dashboard, Profile & Admin UI | Implemented and merged through PR #9; full acceptance verification pending |
| Full-Stack Integration Testing | Pending |
| Deployment & Release | Pending |

See [TODO.md](TODO.md) for the detailed v1.0.0 completion checklist and future development plans.

## 📋 Project Management

Development uses GitHub Projects with a Kanban workflow.

**[View GitHub Project — Auth Practice Development](https://github.com/users/mustafataha5/projects/6)**

`Backlog → Ready → In Progress → In Review → Done`

Each development task should be tracked through a GitHub Issue and implemented on a dedicated branch.

Branch naming examples:

```text
feat/angular-authentication
feat/angular-route-guards
feat/angular-auth-pages
feat/angular-dashboard
feat/angular-admin
docs/update-v1-documentation
test/frontend-auth
chore/docker-deployment
```

## 📚 Learning Resources

- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Angular Documentation](https://angular.dev/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Redis Documentation](https://redis.io/docs/)
- [Docker Documentation](https://docs.docker.com/)
- [GitHub Projects Documentation](https://docs.github.com/en/issues/planning-and-tracking-with-projects)

## 👨‍💻 Author

**Mustafa Taha**

Full-Stack Developer | Data & AI Engineer

GitHub: [@mustafataha5](https://github.com/mustafataha5)

---

**Auth Practice** — Learning secure full-stack application development through practical implementation.
