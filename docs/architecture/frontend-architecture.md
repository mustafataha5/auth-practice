
# Angular Frontend Architecture

**Last updated:** December 9, 2026

**Status:** Angular authentication core, route guards, error pages,
authentication UI, application layout, user dashboard, profile,
admin dashboard and admin user listing are implemented.

Frontend feature implementation is completed through PR #9.
Final automated testing, browser integration testing, security
verification and production deployment remain pending.

## Architecture Principles

- Feature-based application architecture.
- Standalone Angular components.
- Separation of API communication, state and business logic.
- Angular Signals for reactive application state.
- RxJS for asynchronous workflows and request coordination.
- In-memory access token storage.
- Browser-managed HttpOnly refresh cookies.
- Centralized authentication lifecycle management.
- Lazy-loaded feature pages.
- Configuration-driven navigation.
- Reusable shared UI components.
- Backend-enforced authentication and authorization.
- Minimal external dependencies.

## Architecture Overview

```mermaid
flowchart TD
    UI["Feature Components"] --> Facade["AuthFacade"]
    UI --> Admin["AdminService"]
    Facade --> Store["AuthStore"]
    Facade --> Lifecycle["AuthLifecycleService"]
    Facade --> Auth["AuthService"]
    Facade --> Tab["AuthTabService"]
    Auth --> HTTP["HTTP Client"]
    Admin --> HTTP
    HTTP --> Interceptors["HTTP Interceptors"]
    Interceptors --> API["FastAPI Backend"]
    Interceptors --> Refresh["TokenRefreshService"]
    Refresh --> Auth
    Refresh --> Store
```

Feature components consume reactive authentication state
and delegate operations to the appropriate services.

Authentication coordination remains centralized rather than
being duplicated across feature components.

## Project Structure

Simplified implemented directory structure:

```text
frontend/src/
├── environments/
└── app/
    ├── core/
    │   ├── facades/
    │   │   └── auth.facade.ts
    │   ├── guards/
    │   │   ├── auth-ready.ts
    │   │   ├── auth.guard.ts
    │   │   ├── guest.guard.ts
    │   │   └── role.guard.ts
    │   ├── interceptors/
    │   │   ├── auth.interceptor.ts
    │   │   ├── refresh.interceptor.ts
    │   │   └── errorInterceptor.ts
    │   ├── models/
    │   │   ├── admin.model.ts
    │   │   ├── auth-state.model.ts
    │   │   ├── auth.model.ts
    │   │   ├── error.model.ts
    │   │   └── user.model.ts
    │   ├── services/
    │   │   ├── admin.service.ts
    │   │   ├── auth.service.ts
    │   │   ├── auth-lifecycle.service.ts
    │   │   ├── auth-tab.ts
    │   │   └── token-refresh.ts
    │   ├── stores/
    │   │   └── auth.store.ts
    │   ├── utils/
    │   │   ├── auth-error.ts
    │   │   └── return-url.ts
    │   └── validators/
    │       └── password-match.validator.ts
    ├── features/
    │   ├── auth/
    │   │   └── pages/
    │   │       ├── login/
    │   │       └── register/
    │   ├── dashboard/
    │   │   └── pages/dashboard/
    │   ├── profile/
    │   │   └── pages/profile/
    │   └── admin/
    │       ├── dashboard/
    │       └── users/
    ├── shared/
    │   ├── components/
    │   ├── config/
    │   │   └── navigation.config.ts
    │   ├── models/
    │   ├── layouts/app-layout/
    │   └── pages/error-page/
    ├── app.config.ts
    └── app.routes.ts
```

Associated templates, styles and test files are omitted
from this simplified directory tree.

## Architectural Responsibilities

| Component | Responsibility |
|---|---|
| Environment | API endpoint configuration |
| AuthService | Typed authentication, user and role API requests |
| AdminService | Typed administration API requests |
| AuthStore | Signal-based authentication state |
| AuthFacade | Centralized authentication workflows |
| AuthLifecycleService | Lifecycle and session generation coordination |
| AuthTabService | Cross-tab session coordination |
| AuthInterceptor | Attach Bearer tokens to eligible requests |
| RefreshInterceptor | Handle eligible 401 responses and retry once |
| TokenRefreshService | Coordinate refresh requests and token updates |
| ErrorInterceptor | Centralized HTTP error handling |
| Route guards | Frontend authentication and authorization navigation |
| Feature components | Feature-specific presentation and interaction |
| Shared components | Reusable layout and UI functionality |

## Authentication State

AuthStore maintains reactive authentication state using
Angular Signals.

### State Properties

- Access token.
- Current user.
- User roles.
- Authentication status.

### Computed State

- isAuthenticated
- isAdmin
- isLoading
- isInitialized

Authentication requires an authenticated status, a current
access token and current user information.

Administrator state additionally requires the `admin` role.

### Role Normalization

Backend role names are normalized to lowercase when
initializing or updating the authentication store.

For example:

```text
Admin → admin
User  → user
```

Frontend navigation and role guards use lowercase role names.

This normalization is a frontend consistency mechanism.
It does not modify backend permissions or grant additional
authorization.

### Token Storage

Access tokens are held in memory.

Authentication tokens are not intentionally persisted in
localStorage or sessionStorage.

Refresh cookies remain under browser management and are
not accessed directly by Angular.

## Authentication Lifecycle

AuthFacade provides the centralized interface for
authentication operations.

The authentication lifecycle coordinates:

- Login.
- Registration.
- Logout.
- Session restoration.
- Access-token refresh.
- Authentication state transitions.
- Cross-tab authentication events.

AuthLifecycleService tracks operation state and session
generations.

Race protection is implemented to prevent stale asynchronous
responses from overwriting a newer authentication session.

Request timeouts limit indefinite waiting during authentication
operations.

## Cross-Tab Session Coordination

AuthTabService coordinates authentication operations across
browser tabs.

The implementation uses:

- Web Locks API for exclusive authentication operations.
- BroadcastChannel for session-change notifications when available.
- Browser storage events for detecting session revision changes.
- A non-sensitive session revision identifier in localStorage.
- Authentication lifecycle generation checks.

Tokens and user credentials are not stored in the shared
session revision mechanism.

Exclusive session locking fails when the required Web Locks
API is unavailable rather than proceeding without coordination.

Browser compatibility, secure-context requirements and
cross-tab race conditions require acceptance testing before
production deployment.

## HTTP Interceptor Chain

Interceptors are registered in app.config.ts in the following
request order:

```text
ErrorInterceptor
    → AuthInterceptor
        → RefreshInterceptor
            → FastAPI
```

Responses pass back through the interceptor chain.

### Authentication Interceptor

The authentication interceptor attaches the current access
token to eligible API requests using:

```http
Authorization: Bearer <access_token>
```

Authentication credentials must not be attached to unrelated
external destinations.

### Refresh Interceptor

Automatic refresh is restricted to explicitly supported
protected GET requests.

Supported API endpoints include:

- `/auth/me`
- `/users/me/roles`
- `/admin/users`
- `/admin/stats`

Refresh behavior includes:

- Shared in-flight refresh requests.
- Coordinated access-token updates.
- Handling late 401 responses.
- Retrying eligible requests at most once.
- Authentication lifecycle generation validation.
- Cross-tab session validation.
- Authentication failure handling.

Refresh requests are not blindly retried.

HTTP 403 responses do not initiate token refresh.

Login, refresh and logout use credentialed HTTP requests.
Refresh cookies remain browser-managed.

### Global Error Interceptor

The global error interceptor centralizes HTTP error handling.

Feature components remain responsible for displaying relevant
contextual errors.

Authentication credentials, access tokens and refresh tokens
must not be exposed through application logs.

## Application Startup

Application startup initialization is registered using
Angular's `provideAppInitializer`.

The initializer invokes `AuthFacade.initialize()`.

During startup, the authentication workflow attempts to
restore an existing refresh-cookie session and populate
the authentication store.

Route guards wait for authentication readiness before making
navigation decisions.

Browser acceptance testing remains required for:

- Valid sessions.
- Expired sessions.
- Revoked sessions.
- Missing refresh cookies.
- Unavailable backend services.
- Concurrent startup and authentication operations.

## API Models

| Model | Properties |
|---|---|
| LoginRequest | email, password |
| UserRegister | email, password |
| TokenResponse | access_token, expires_in, token_type |
| UserResponse | id, email, is_active, created_at |
| UserRolesResponse | user_id, roles |
| AdminUserResponse | id, email, is_active |
| AdminStatsResponse | total_users, active_users, admin_users |
| AdminUsersQuery | limit, offset |
| LogoutResponse | message |

Registration passwords are validated against the configured
8–128 character length requirement.

Backend schema validation remains authoritative.

## Route Architecture

Application routes are declared in app.routes.ts.

Feature components are lazy-loaded using loadComponent.

### Route Access

| Route | Access | Guard |
|---|---|---|
| `/` | Redirect to dashboard | Destination guard |
| `/login` | Guest | guestGuard |
| `/register` | Guest | guestGuard |
| `/dashboard` | Authenticated | authGuard |
| `/profile` | Authenticated | authGuard |
| `/admin` | Administrator | authGuard + roleGuard |
| `/admin/users` | Administrator | authGuard + roleGuard |
| Supported error routes | Public | None |
| Unknown routes | Public 404 page | None |

### Route Hierarchy

```mermaid
flowchart TD
    Root["Angular Router"] --> Guest["Guest Routes"]
    Root --> Protected["Protected AppLayout"]
    Root --> Errors["Public Error Pages"]

    Guest --> Login["Login"]
    Guest --> Register["Register"]

    Protected --> Workspace["Workspace"]
    Protected --> Admin["Administration"]

    Workspace --> Dashboard["Dashboard"]
    Workspace --> Profile["Profile"]

    Admin --> Stats["Admin Dashboard"]
    Admin --> Users["Admin Users"]
```

The protected layout applies authGuard to both parent
and child navigation.

Administration routes additionally apply roleGuard with:

```typescript
data: {
  roles: ['admin']
}
```

### Authentication Guard

Prevents unauthenticated users from accessing protected routes.

Unauthenticated navigation is redirected to the login page.

### Guest Guard

Prevents authenticated users from unnecessarily accessing
login and registration pages.

### Role Guard

The role guard waits for authentication readiness and checks
the required roles declared in route data.

- Unauthenticated users are redirected to login.
- Missing or invalid required-role configuration is denied.
- Users without a required role are redirected to `/403`.
- Users satisfying at least one required role may proceed.

Return URLs are subject to the application's internal
return URL validation.

Frontend guards improve navigation and user experience.
They do not replace backend authorization.

## Dynamic Error Pages

A reusable standalone ErrorPage component supports
the following HTTP error codes:

- Client errors: 400, 401, 403, 404, 405, 408,
  409, 422 and 429.
- Server errors: 500, 502, 503 and 504.

Error configurations define:

- Page titles.
- Descriptions.
- SVG icons.
- Reusable color themes.
- Navigation actions.

Error routes are generated dynamically.

Examples:

```text
/401
/403
/404
/500
```

The component uses Angular Signals, computed state,
OnPush change detection and Tailwind CSS.

Unknown routes render the 404 error page.

Feature-level errors, authentication failures and form
validation errors are handled contextually rather than
automatically redirecting to full-page errors.

## Application Layout and Navigation

The authenticated application uses a reusable AppLayout
component containing:

- Responsive sidebar.
- Application header.
- Account dropdown.
- Inline footer.
- Child router outlet.

### Shared Component Responsibilities

| Component | Responsibility |
|---|---|
| AppLayout | Responsive layout state, page titles and logout |
| Sidebar | Role-based navigation and collapse controls |
| Header | Account information, mobile navigation and logout events |
| Icon | Reusable dependency-free SVG icons |
| Navigation configuration | Typed navigation groups, roles and destinations |
| RouterOutlet | Rendering protected feature pages |
| AuthFacade | Authentication and session lifecycle |

### Layout State

AppLayout manages the following reactive state:

- sidebarOpen: mobile navigation visibility.
- sidebarCollapsed: desktop collapse preference.
- isDesktop: current responsive breakpoint.
- effectiveCollapsed: desktop-only collapsed presentation.
- pageTitle: active route title.
- isLoggingOut: logout operation and navigation state.

The desktop sidebar supports expanded and collapsed widths
of 256px and 72px respectively.

The mobile sidebar uses its expanded presentation and is
controlled independently from desktop preferences.

The sidebar preference is stored in localStorage.

A separate non-sensitive session revision identifier is
also maintained for cross-tab coordination.

Authentication tokens are not stored in either mechanism.

### Navigation Configuration

Navigation groups are declared in:

```text
shared/config/navigation.config.ts
```

The navigation model supports:

- Navigation labels.
- Routes.
- Icon names.
- Required roles.
- Disabled states.

Current navigation configuration:

| Group | Item | Route | Required role | Enabled |
|---|---|---|---|---|
| Workspace | Dashboard | `/dashboard` | None | Yes |
| Workspace | My Profile | `/profile` | None | Yes |
| Administration | Overview | `/admin` | admin | Yes |
| Administration | Users | `/admin/users` | admin | Yes |

Workspace navigation requires an authenticated session.

Administration navigation is visible only to administrators.

Navigation visibility is a presentation concern and does
not replace route guards or backend authorization.

### Logout

The header emits a logout request to AppLayout.

AppLayout delegates session termination to AuthFacade and
waits for the logout navigation to complete.

If server-side revocation cannot be confirmed, the login
page displays a dismissible warning.

### Icons

A shared SVG Icon component provides:

- Type-safe icon names.
- Configurable sizes.
- Configurable stroke widths.
- Reusable visual definitions.

No external Angular icon library is required.

## Authentication UI

### Login Page

Location:

```text
features/auth/pages/login/
```

Responsibilities:

- Reactive login form.
- Email and password validation.
- Submission state.
- Contextual authentication errors.
- Safe return URL handling.
- Navigation after successful authentication.

### Registration Page

Location:

```text
features/auth/pages/register/
```

Responsibilities:

- Reactive registration form.
- Email and password validation.
- Password confirmation.
- Password-match validation.
- Submission state.
- Contextual API errors.
- Registration success state.
- Navigation to login.

Both authentication pages delegate authentication
operations to AuthFacade.

## User Dashboard

Location:

```text
features/dashboard/pages/dashboard/
```

Route: `/dashboard`

The dashboard provides an authenticated workspace overview.

Implemented information includes:

- Account email.
- Session status.
- Account active/inactive status.
- Account creation date.
- Assigned roles.
- Profile quick link.
- Role-aware administration quick link.

The dashboard reads authentication state from AuthFacade.

Quick navigation links are derived from the shared
navigation configuration.

No duplicate user API request is required simply to
render the current authentication state.

The component uses OnPush change detection, Angular
Signals and reusable shared icons.

## User Profile

Location:

```text
features/profile/pages/profile/
```

Route: `/profile`

The profile page provides a read-only representation
of the authenticated user's account.

Displayed information includes:

- User ID.
- Email address.
- Account creation date.
- Account active/inactive status.
- Assigned roles.
- Account initials.

User information is obtained through AuthFacade.

Profile editing, password changes and account deletion
are outside the current v1 scope.

## Administration Dashboard

Location:

```text
features/admin/dashboard/
```

Route: `/admin`

Required role: `admin`

The administration dashboard retrieves statistics through
AdminService.

Backend endpoint:

```http
GET /api/v1/admin/stats
```

Displayed statistics include:

- Total users.
- Active users.
- Administrator users.

### Component State

- stats: current statistics or null.
- isLoading: request loading state.
- error: contextual request error.

The component implements:

- Administrator-state checks.
- Duplicate request prevention while loading.
- A 15-second request timeout.
- Lifecycle-aware subscription cleanup.
- HTTP 403-specific error messaging.
- General API failure handling.

Statistics are displayed only when the current frontend
state still indicates administrator access.

The backend independently enforces administrator permissions.

## Administration Users

Location:

```text
features/admin/users/
```

Route: `/admin/users`

Required role: `admin`

The administration users page provides read-only access
to registered application users.

Backend endpoint:

```http
GET /api/v1/admin/users
```

### User Information

- User email.
- Account active/inactive status.

### Pagination

Pagination is implemented using the backend's `limit`
and `offset` parameters.

The frontend displays 20 users per page.

To determine whether another page exists, the component
requests one additional record.

Example:

```http
GET /api/v1/admin/users?limit=21&offset=0
```

If 21 records are returned:

- The first 20 records are displayed.
- The next-page control becomes available.

The extra record is not displayed on the current page.

### Filtering

Implemented filters include:

- Case-insensitive email search.
- All account statuses.
- Active accounts.
- Inactive accounts.

Search and status filtering operate on the currently
loaded page, not the entire database.

Server-side global search and filtering are not
implemented in the current API.

### Component State

- users: current page of users.
- isLoading: loading state.
- error: contextual request error.
- offset: current API offset.
- hasNext: next-page availability.
- search: email search value.
- status: selected account status.

Computed state provides:

- Current page number.
- Filtered users.

The component implements:

- Administrator-state checks.
- Previous and next page navigation.
- Duplicate request prevention while loading.
- A 15-second request timeout.
- Lifecycle-aware subscription cleanup.
- Permission-specific error messages.
- General API failure handling.

User creation, editing, deletion, activation changes
and role management are outside the current admin UI scope.

## State Management Strategy

The application uses Angular Signals for synchronous
reactive state and RxJS for asynchronous workflows.

### Application-Level State

Centralized authentication state is maintained in AuthStore.

Authentication state is consumed through AuthFacade
where appropriate.

### Feature-Level State

Feature-specific state remains local to feature components.

Examples:

- Admin statistics.
- User listing.
- Pagination.
- Search and filtering.
- Loading indicators.
- Contextual errors.

Feature-local state is not unnecessarily added to
the global authentication store.

A separate global NgRx store is not required for
the current application scope.

## Security Boundaries

The frontend is not a trusted authorization boundary.

Security-sensitive operations must be validated by
the FastAPI backend.

Frontend controls include:

- In-memory access tokens.
- Browser-managed refresh cookies.
- Authentication and role guards.
- Restricted automatic request retries.
- Authentication lifecycle coordination.
- Cross-tab session coordination.
- Internal return URL validation.
- Contextual error handling.
- Role-aware navigation.

Backend responsibilities include:

- Credential validation.
- Password hashing.
- Token validation.
- Session revocation.
- CSRF validation.
- Rate limiting.
- Role-based authorization.
- Database access control.

Production security configuration and browser behavior
require additional integration verification.

OWASP Top 10, ASVS and the OWASP Cheat Sheet Series
are used as security reference guidelines.

No formal OWASP compliance claim is made.

## Implementation Status

### Completed Implementation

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
- [x] Authentication guard.
- [x] Guest guard.
- [x] Role guard.
- [x] Backend role-name normalization.
- [x] Global error handling.
- [x] Dynamic error pages.
- [x] Login page.
- [x] Registration page.
- [x] Protected application layout.
- [x] Responsive sidebar and header.
- [x] Role-aware navigation configuration.
- [x] User dashboard.
- [x] User profile.
- [x] Admin statistics dashboard.
- [x] Admin user listing.
- [x] Admin user pagination.
- [x] Page-local search and filtering.
- [x] Admin route protection.

### Reported Verification

- [x] TypeScript compilation on December 7 baseline.
- [x] Angular production build on December 7 baseline.
- [x] Successful manual authentication checks reported.
- [x] Responsive desktop and mobile checks reported.
- [x] Manual role-based access checks reported.

### Pending Verification

- [ ] TypeScript compilation against merged PR #9 baseline.
- [ ] Angular production build against merged PR #9 baseline.
- [ ] Complete frontend automated test execution.
- [ ] Authentication and role guard test coverage.
- [ ] Authentication lifecycle integration testing.
- [ ] Cross-tab session coordination testing.
- [ ] Dashboard and profile acceptance testing.
- [ ] Admin statistics acceptance testing.
- [ ] Admin pagination and filtering acceptance testing.
- [ ] Direct API authorization verification.
- [ ] Responsive layout regression testing.
- [ ] Production deployment verification.

## Related Documentation

- [Backend Architecture](backend-architecture.md)
- [Authentication](../security/authentication.md)
- [Authorization](../security/authorization.md)
- [Security Testing](../security/security-testing.md)
- [Database Design](../database/database-design.md)
- [Project Roadmap](../../TODO.md)
