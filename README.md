# 🔐 Auth Practice

**A full-stack authentication and authorization learning project built with Angular, FastAPI, PostgreSQL, Redis, and Docker.**

Auth Practice explores secure authentication, role-based authorization, and modern web application security, guided by OWASP recommendations. The goal is to build a reusable authentication reference implementation before integrating similar features into larger applications.

> **Project Status:** 🚧 V1.0.0 — Backend implemented (30/30 tests passing) | Angular frontend in development
>
> **Backend API version:** 0.1.0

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
| Frontend state | Angular Signals, RxJS (planned integration) |
| Backend | Python, FastAPI, Pydantic |
| ORM | SQLAlchemy 2.x |
| Database | PostgreSQL 17 |
| Rate limiting | Redis 7 |
| Migrations | Alembic |
| Authentication | JWT Bearer tokens, HttpOnly refresh cookies |
| Password Security | Argon2id |
| Infrastructure | Docker, Docker Compose |
| Backend Testing | Pytest, HTTPX |
| Frontend Testing | Angular Testing Utilities (planned) |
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

Current and planned layout:

```text
auth-prcatice/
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
│       │   │   ├── guards/
│       │   │   └── interceptors/
│       │   ├── features/
│       │   │   ├── auth/
│       │   │   ├── dashboard/
│       │   │   ├── profile/
│       │   │   └── admin/
│       │   ├── layouts/
│       │   └── shared/
│       └── environments/
├── docs/
├── compose.yaml
├── .env.example
├── .gitignore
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

### Frontend — In Development

- Angular environment configuration and typed API models
- Authentication and administration HTTP services
- Signal-based authentication state (planned)
- Reactive login and registration forms (planned)
- HTTP interceptors and coordinated automatic refresh (planned)
- Authentication, guest, and role guards (planned)
- User profile and read-only admin dashboard (planned)
- Secure error handling and session restoration (planned)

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
- No secrets committed to Git

The planned SPA keeps access tokens in memory and leaves refresh tokens under browser-managed HttpOnly cookies. Refresh requests must be coordinated to avoid unintended reuse detection. Production cookie attributes, CORS, and HTTPS configuration require integration verification.

> Angular route guards improve navigation and user experience; FastAPI remains responsible for enforcing authorization. Passing automated tests does not constitute an independent security audit.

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
| Sessions | 11 |
| RBAC | 8 |
| Refresh security | 3 |
| Rate limiting | 1 |
| **Total** | **30** |

From the backend directory with dependencies and test configuration prepared:

```bash
python -m pytest tests/*.py -v
```

## 🚀 Local Development

Configure local environment variables using the project's example configuration. Do not commit real credentials.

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

### Phase 1 — Project Setup
- [x] Initialize GitHub repository
- [x] Create GitHub Project board
- [x] Initialize Angular application
- [x] Initialize FastAPI backend
- [x] Configure PostgreSQL and Redis using Docker Compose

### Phase 2 — Database & Architecture
- [x] Design ER diagram
- [x] Implement SQLAlchemy models
- [ ] Verify Alembic migration workflow and documentation
- [x] Implement database connection

### Phase 3 — Backend Authentication
- [x] Implement user registration and login
- [x] Implement password hashing
- [x] Generate and validate JWTs
- [x] Implement refresh rotation and reuse detection
- [x] Implement logout and session revocation

### Phase 4 — Angular Authentication
- [x] Define API contracts
- [x] Implement authentication and administration services
- [ ] Verify frontend build and HTTP provider configuration
- [ ] Manage authentication state using Signals
- [ ] Implement HTTP interceptors and coordinated refresh
- [ ] Implement authentication and guest guards
- [ ] Build login and registration pages
- [ ] Implement session restoration
- [ ] Build protected dashboard and profile

### Phase 5 — Authorization & Security
- [x] Implement backend role enforcement
- [x] Implement admin-only API endpoints
- [x] Implement backend CSRF and trusted-origin checks
- [x] Implement rate limiting
- [x] Test backend security scenarios
- [ ] Implement frontend role guards
- [ ] Build read-only admin dashboard and user listing
- [ ] Verify browser cookie behavior and full-stack security

### Phase 6 — Testing & Release
- [x] Write backend authentication and authorization tests
- [x] Pass backend test suite (30/30)
- [ ] Write Angular tests for critical authentication flows
- [ ] Complete full-stack integration testing
- [ ] Configure GitHub Actions
- [ ] Dockerize frontend and backend
- [ ] Complete documentation
- [ ] Release V1.0.0

## 📋 Project Management

Development uses GitHub Projects with a Kanban workflow.

**[View GitHub Project — Auth Practice Development](https://github.com/users/mustafataha5/projects/6)**

`Backlog → Ready → In Progress → In Review → Done`

Each development task should be tracked through a GitHub Issue and implemented on a dedicated branch.

Suggested frontend feature branches:

```text
feat/angular-authentication
feat/angular-dashboard
feat/angular-admin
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
