# Angular Frontend Architecture

**Last updated:** December 9, 2026

**Status:** Authentication core, guards, error pages, login, registration and application layout implemented. Initial dashboard exists. The December 7 build passed; latest build and browser integration verification remain pending.

## Architecture principles

- Feature-based application architecture.
- Separation of API communication, state and business logic.
- Angular Signals for reactive authentication state.
- RxJS for asynchronous workflows and request coordination.
- In-memory access token storage.
- Browser-managed HttpOnly refresh cookies.
- Centralized authentication lifecycle management.

## Structure

Current and planned structure:

frontend/src/
├── environments/
└── app/
    ├── core/
    │   ├── models/
    │   ├── services/
    │   │   ├── auth.service.ts
    │   │   ├── admin.service.ts
    │   │   ├── token-refresh.ts
    │   │   └── auth-lifecycle.service.ts
    │   ├── stores/
    │   ├── facades/
    │   ├── interceptors/
    │   │   ├── auth.interceptor.ts
    │   │   └── refresh.interceptor.ts
    │   └── guards/
    ├── features/         (auth and dashboard implemented)
    ├── shared/
    │   ├── components/
    │   ├── config/
    │   ├── models/
    │   ├── layouts/app-layout/
    │   └── pages/error-page/
    └── app.config.ts

Additional lifecycle and tab-coordination files are maintained
within the authentication core.

## Responsibilities

| Component | Responsibility |
|---|---|
| Environment | Development and production API configuration |
| AuthService | Typed authentication, user and role API requests |
| AdminService | Typed admin user listing and statistics requests |
| AuthStore | Signal-based authentication state and computed values |
| AuthFacade | Centralized authentication workflow orchestration |
| AuthLifecycleService | Authentication lifecycle and session coordination |
| Auth interceptor | Attach Bearer tokens to eligible API requests |
| Refresh interceptor | Handle eligible 401 responses and retry once |
| TokenRefreshService | Coordinate refresh requests and token updates |
| Startup initialization | Restore an existing session on application startup |
| Tab coordination | Coordinate authentication events across browser tabs |

## Authentication state

AuthStore maintains reactive authentication state using Angular,
Signals, including:

- Access token.
- Current user.
- User roles.
- Authentication status.
- Computed authentication and administrator state.

Access tokens are held in memory and are not intentionally
persisted in localStorage or sessionStorage.

## Authentication lifecycle

AuthFacade provides a centralized interface for authentication
operations.

The lifecycle coordinates:

- Login.
- Registration.
- Logout.
- Session restoration.
- Access-token refresh.
- Authentication state transitions.

Race protection is implemented to prevent stale asynchronous
responses from overwriting a newer authentication session.

Request timeouts limit indefinite waiting during authentication
operations.

## HTTP interceptor chain

The authentication interceptor attaches the current access
token to eligible API requests.

The refresh interceptor handles eligible protected GET requests
that return HTTP 401.

Refresh behavior includes:

- Shared in-flight refresh requests.
- Coordinated access-token updates.
- Handling late 401 responses.
- Retrying eligible requests at most once.
- Authentication failure handling.
- Cross-tab session coordination.

Refresh requests are not blindly retried.

HTTP 403 responses do not initiate token refresh.

Login, refresh and logout use credentialed HTTP requests.
Refresh cookies remain browser-managed.

## Application startup

The application implements startup session restoration.

When Angular initializes, the authentication lifecycle attempts
to restore an existing refresh-cookie session and populate
the authentication state.

Browser testing is still required for valid, expired, revoked
and unavailable sessions.

## API models

- LoginRequest: email, password.
- UserRegister: email, password (8–128 characters).
- TokenResponse: access_token, expires_in, token_type.
- UserResponse: id, email, is_active, created_at.
- UserRolesResponse: user_id, roles.
- AdminUserResponse: id, email, is_active.
- AdminStatsResponse: total_users, active_users, admin_users.
- LogoutResponse: message.

## Dynamic error pages

A reusable standalone ErrorPage component supports
the following HTTP error codes:

- Client errors: 400, 401, 403, 404, 405, 408,
  409, 422 and 429.
- Server errors: 500, 502, 503 and 504.

Error configurations define titles, descriptions,
SVG icons, reusable color themes and navigation actions.

Error routes are generated dynamically from the
supported error codes.

The component uses Angular Signals, computed state,
OnPush change detection and Tailwind CSS.

Unknown routes render the 404 error page.

Feature-level errors, authentication failures and form
validation errors are handled contextually rather than
automatically redirecting to full-page errors.


## Application layout and navigation

The authenticated application uses a reusable AppLayout
component containing a responsive sidebar, header, inline footer
and child router outlet.

| Component | Responsibility |
|---|---|
| AppLayout | Responsive layout state, page titles and logout |
| Sidebar | Role-based navigation and collapse controls |
| Header | Account information, mobile navigation and logout events |
| Icon | Reusable dependency-free SVG icons |
| Navigation configuration | Typed navigation groups, roles and destinations |
| RouterOutlet | Rendering protected feature pages |
| AuthFacade | Authentication and session lifecycle |

### Layout state

AppLayout owns the following signals:

- sidebarOpen: mobile navigation visibility.
- sidebarCollapsed: desktop collapse preference.
- isDesktop: current responsive breakpoint.
- effectiveCollapsed: desktop-only collapsed presentation.
- pageTitle: active route title.
- isLoggingOut: logout operation and navigation state.

The desktop sidebar supports expanded and collapsed widths
of 256px and 72px respectively.

The mobile sidebar always uses its expanded presentation
and is controlled independently from desktop preferences.

Only the non-sensitive sidebar preference is stored in
localStorage. Authentication tokens are never stored there.

### Navigation

Navigation groups are declared using typed configuration.

Items may specify required roles and a disabled state for
features that are still under development.

Navigation visibility is a presentation concern and does
not replace backend authorization or route guards.

### Logout

The header emits a logout request to AppLayout.

AppLayout delegates session termination to AuthFacade and
waits for the logout navigation to complete.

If server-side revocation cannot be confirmed, the login
page displays a dismissible warning.

### Icons

A shared SVG Icon component provides type-safe icon names,
configurable sizes and stroke widths.

No external Angular icon library is required.


## Feature routes

Login and registration are lazy-loaded guest routes. The protected layout uses authGuard on both parent and child navigation. The initial /dashboard page displays email, session status and roles. Profile and administration navigation entries remain disabled until their feature routes are implemented.

## Implementation status

- [x] Angular environment configuration.
- [x] Typed API models and HTTP services.
- [x] Signal-based authentication store.
- [x] Authentication facade.
- [x] Authentication and refresh interceptors.
- [x] Coordinated token refresh.
- [x] Authentication lifecycle management.
- [x] Startup session restoration.
- [x] Cross-tab session coordination.
- [x] Authentication race protection.
- [x] Authentication request timeouts.
- [x] TypeScript compilation (December 7 baseline).
- [x] Angular production build (December 7 baseline).
- [ ] Latest application layout build verification.
- [x] Authentication guard.
- [x] Guest guard.
- [x] Role guard implementation; admin route wiring pending.
- [x] Global error handling.
- [x] Login and registration UI.
- [x] Protected application layout and initial dashboard.
- [ ] Complete dashboard, profile and admin pages.
- [ ] Browser integration testing.
- [ ] Frontend automated tests.
- [ ] Production deployment.

See [Authentication](../security/authentication.md),
[Authorization](../security/authorization.md) and
[Security Testing](../security/security-testing.md).