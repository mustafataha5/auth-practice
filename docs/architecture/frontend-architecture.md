
# Angular Frontend Architecture

**Last updated:** December 12, 2026

**Target application release:** v1.0.0

**Status:** Frontend feature implementation and automated
verification are completed through PR #15.

The latest reported verification baseline contains 522
passing frontend tests across 24 test files.

TypeScript application and test compilation, Angular
production build and npm dependency audit completed
successfully.

Full-stack integration, browser security acceptance
testing and production deployment remain pending.

## 1. Architecture Principles

- Standalone Angular components.
- Feature-based application organization.
- Separation of concerns.
- Centralized authentication state.
- Authentication workflow orchestration through a facade.
- Typed API request and response contracts.
- Functional HTTP interceptors and route guards.
- Angular Signals for reactive state.
- RxJS for asynchronous operations.
- Lazy-loaded feature components.
- Reusable shared UI components.
- OnPush change detection.
- Secure-by-design and defense-in-depth principles.
- Responsive and accessible user interfaces.
- Maintainability and automated verification.
- Minimal unnecessary dependencies.

## 2. Technology Stack

| Component | Technology | Responsibility |
|---|---|---|
| Framework | Angular | Application architecture and UI |
| Language | TypeScript | Typed application development |
| State management | Angular Signals | Reactive synchronous state |
| Async operations | RxJS | HTTP and asynchronous workflows |
| HTTP client | Angular HttpClient | Backend communication |
| Routing | Angular Router | Navigation and route protection |
| Forms | Reactive Forms | Form state and validation |
| Styling | Tailwind CSS | Responsive application styling |
| Icons | Shared SVG component | Dependency-free application icons |
| Testing | Angular Testing Utilities | Services and component verification |
| Test runner | Vitest | Automated test execution |
| Test environment | jsdom | Simulated browser environment |

## 3. Architecture Overview

```mermaid
flowchart TD
    Pages["Feature Pages"] --> Facade["AuthFacade"]
    Pages --> AdminService["AdminService"]

    Facade --> Store["AuthStore"]
    Facade --> AuthService["AuthService"]
    Facade --> Lifecycle["AuthLifecycleService"]
    Facade --> Tabs["AuthTabService"]

    AuthService --> HTTP["HttpClient"]
    AdminService --> HTTP

    HTTP --> Interceptors["HTTP Interceptors"]
    Interceptors --> API["FastAPI Backend"]
```

The frontend separates presentation, authentication
orchestration, state management and backend communication.

Feature components consume authentication state through
AuthFacade where appropriate.

Authentication services manage API communication.
The authentication store maintains reactive session state.

The backend remains responsible for enforcing
authentication and authorization.

## 4. Project Structure

Simplified implemented frontend structure:

```text
frontend/
├── public/
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── facades/
│   │   │   │   ├── auth.facade.ts
│   │   │   │   └── auth.facade.spec.ts
│   │   │   ├── guards/
│   │   │   │   ├── auth-ready.ts
│   │   │   │   ├── auth.guard.ts
│   │   │   │   ├── guest.guard.ts
│   │   │   │   ├── role.guard.ts
│   │   │   │   └── auth-guards.spec.ts
│   │   │   ├── interceptors/
│   │   │   │   ├── auth.interceptor.ts
│   │   │   │   ├── auth.interceptor.spec.ts
│   │   │   │   ├── refresh.interceptor.ts
│   │   │   │   ├── refresh.interceptor.spec.ts
│   │   │   │   ├── errorInterceptor.ts
│   │   │   │   └── errorInterceptor.spec.ts
│   │   │   ├── models/
│   │   │   ├── services/
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.service.spec.ts
│   │   │   │   ├── admin.service.ts
│   │   │   │   ├── admin.service.spec.ts
│   │   │   │   ├── auth-lifecycle.service.ts
│   │   │   │   ├── auth-lifecycle.service.spec.ts
│   │   │   │   ├── auth-tab.ts
│   │   │   │   ├── auth-tab.spec.ts
│   │   │   │   ├── token-refresh.ts
│   │   │   │   └── token-refresh.spec.ts
│   │   │   ├── stores/
│   │   │   │   ├── auth.store.ts
│   │   │   │   └── auth.store.spec.ts
│   │   │   ├── utils/
│   │   │   │   ├── api-url.util.ts
│   │   │   │   ├── api-url.util.spec.ts
│   │   │   │   ├── auth-error.ts
│   │   │   │   ├── return-url.ts
│   │   │   │   └── return-url.spec.ts
│   │   │   └── validators/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   │   └── pages/
│   │   │   │       ├── login/
│   │   │   │       └── register/
│   │   │   ├── dashboard/
│   │   │   │   └── pages/dashboard/
│   │   │   ├── profile/
│   │   │   │   └── pages/profile/
│   │   │   └── admin/
│   │   │       ├── dashboard/
│   │   │       └── users/
│   │   ├── shared/
│   │   │   ├── components/
│   │   │   │   ├── header/
│   │   │   │   ├── sidebar/
│   │   │   │   └── icon/
│   │   │   ├── config/
│   │   │   ├── layouts/app-layout/
│   │   │   ├── models/
│   │   │   └── pages/error-page/
│   │   ├── app.config.ts
│   │   ├── app.routes.ts
│   │   └── app.spec.ts
│   └── environments/
├── angular.json
├── openapi.json
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.app.json
└── tsconfig.spec.json
```

Component templates, styles and selected supporting files
are omitted from this simplified structure.

## 5. Architectural Responsibilities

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
| RefreshInterceptor | Handle eligible HTTP 401 responses and retry once |
| TokenRefreshService | Coordinate refresh requests and token updates |
| ErrorInterceptor | Centralized HTTP error propagation and restricted logging |
| Route guards | Authentication and authorization navigation |
| API URL utilities | Validate eligible API request destinations |
| Return URL utility | Validate internal post-login destinations |
| Feature components | Feature-specific presentation and interaction |
| Shared components | Reusable layout and UI functionality |

## 6. Authentication State

Location:

```text
src/app/core/stores/auth.store.ts
```

AuthStore maintains reactive authentication state using
Angular Signals.

### 6.1 State Properties

- Access token.
- Current user.
- User roles.
- Authentication status.

### 6.2 Computed State

- isAuthenticated
- isAdmin
- isLoading
- isInitialized

Authentication requires:

- An authenticated status.
- A current access token.
- Current user information.

Administrator state additionally requires the admin role.

### 6.3 Role Normalization

Backend role names are normalized to lowercase when
initializing or updating the authentication store.

```text
USER  → user
ADMIN → admin
```

Frontend navigation and role guards use lowercase
role names.

Role normalization provides a consistent frontend
representation of backend role information.

Backend permissions are enforced independently.

### 6.4 Token Storage

Access tokens are held in memory.

Authentication tokens are not intentionally persisted
in localStorage or sessionStorage.

Refresh cookies are managed by the browser and remain
inaccessible to Angular through ordinary JavaScript
cookie access.

Non-sensitive UI preferences and session revision
identifiers may be persisted locally.

## 7. Authentication Facade

Location:

```text
src/app/core/facades/auth.facade.ts
```

AuthFacade provides a centralized interface for
authentication operations.

Responsibilities include:

- Login orchestration.
- Registration orchestration.
- Logout orchestration.
- Startup session restoration.
- Authentication state updates.
- Current-user retrieval.
- Current-role retrieval.
- Authentication lifecycle coordination.
- Cross-tab session coordination.

Feature components consume the facade rather than
coordinating the complete authentication workflow
independently.

This keeps authentication operations consistent across
application features.

## 8. Authentication Lifecycle

Location:

```text
src/app/core/services/auth-lifecycle.service.ts
```

AuthLifecycleService tracks authentication operation
state and session generations.

Lifecycle coordination reduces the risk of asynchronous
responses from older operations overwriting newer
authentication state.

Implemented behavior includes:

- Authentication busy-state tracking.
- Operation generation tracking.
- Session invalidation.
- Stale operation detection.
- Authentication race protection.
- Coordination with token refresh.
- Coordination with cross-tab session changes.

Request timeouts limit indefinite waiting during
supported authentication operations.

The frontend regression suite includes lifecycle
and authentication race-protection tests.

Real browser race conditions require further full-stack
integration verification.

## 9. Cross-Tab Session Coordination

Location:

```text
src/app/core/services/auth-tab.ts
```

AuthTabService coordinates authentication operations
across browser tabs.

### 9.1 Browser Mechanisms

| Browser mechanism | Responsibility |
|---|---|
| Web Locks API | Exclusive authentication operation coordination |
| BroadcastChannel | Session-change notifications |
| Storage events | Session revision synchronization |
| localStorage | Non-sensitive session revision identifier |
| AbortController | Lock acquisition timeout |

Current coordination identifiers:

| Identifier | Value |
|---|---|
| Web Locks name | auth-practice-session-lock |
| Broadcast channel | auth-practice-session |
| Storage revision key | auth-practice-session-revision |

Authentication passwords, access tokens and refresh tokens
are excluded from the session revision mechanism.

### 9.2 Exclusive Authentication Operations

Operations coordinated through AuthTabService request
an exclusive browser lock.

The service verifies the current session revision
after acquiring the lock.

The operation remains under the lock until its
observable completes or fails.

```mermaid
flowchart TD
    Operation["Authentication operation"] --> Lock["Request exclusive lock"]
    Lock --> Acquired{"Lock acquired?"}

    Acquired -->|Yes| Check["Validate session revision"]
    Acquired -->|No| Reject["Reject operation"]

    Check --> Current{"Revision current?"}
    Current -->|Yes| Execute["Execute operation"]
    Current -->|No| Invalidate["Invalidate local session"]

    Execute --> Release["Release lock after completion"]
```

Lock acquisition is limited by a 30-second timeout.

When the required Web Locks API is unavailable, the
coordinated operation fails instead of proceeding
without its required lock.

### 9.3 Session Revision Synchronization

When an authentication session change is published:

1. Generate a new session revision identifier.
2. Update the local revision value.
3. Persist the revision in localStorage.
4. Publish a session-change notification when
   BroadcastChannel is available.

Other tabs detect revision changes through broadcast
notifications or browser storage events.

When a different revision is detected, the service:

- Updates its observed revision.
- Invalidates the authentication lifecycle.
- Clears the local authentication session.

Repeated notifications for the same revision do not
repeat session invalidation.

### 9.4 Lifecycle Cleanup

AuthTabService releases its browser event listeners
when the service is destroyed.

The broadcast channel is closed during destruction.

### 9.5 Automated Verification

The AuthTabService test suite contains 13 tests
covering:

- Session revision publication.
- Broadcast synchronization.
- Duplicate notification handling.
- Relevant and unrelated storage events.
- Storage clearing.
- Stale session rejection.
- Exclusive lock acquisition.
- Operation completion under a lock.
- Session changes while waiting for a lock.
- Unavailable Web Locks.
- Lock acquisition timeout.
- Error propagation and timer cleanup.
- Listener and channel cleanup.

These tests simulate browser APIs.

Real multi-tab execution, browser compatibility,
secure-context requirements and concurrent refresh
behavior remain part of Step 23.

## 10. HTTP Interceptor Architecture

Interceptors are registered in:

```text
src/app/app.config.ts
```

Request order:

```mermaid
flowchart TD
    Request["HttpClient request"]
    Request --> Error["ErrorInterceptor"]
    Error --> Auth["AuthInterceptor"]
    Auth --> Refresh["RefreshInterceptor"]
    Refresh --> API["FastAPI"]
```

Responses pass back through the interceptor chain.

### 10.1 Authentication Interceptor

Location:

```text
src/app/core/interceptors/auth.interceptor.ts
```

The authentication interceptor attaches the current
access token to eligible API requests.

```http
Authorization: Bearer <access_token>
```

API destination validation restricts token attachment
to supported application API destinations.

Authentication credentials must never be attached
to unrelated external destinations.

This behavior is covered by authentication interceptor
and API URL utility tests.

### 10.2 Refresh Interceptor

Location:

```text
src/app/core/interceptors/refresh.interceptor.ts
```

Automatic refresh is restricted to explicitly supported
protected GET requests.

Supported endpoints include:

- /auth/me
- /users/me/roles
- /admin/users
- /admin/stats

Refresh behavior includes:

- Handling eligible HTTP 401 responses.
- Shared in-flight refresh requests.
- Coordinated access-token updates.
- Handling late HTTP 401 responses.
- Retrying eligible requests at most once.
- Authentication lifecycle generation validation.
- Cross-tab session revision validation.
- Authentication failure handling.

HTTP 403 responses do not initiate automatic token refresh.

Authentication requests are excluded from unsupported
automatic refresh and retry behavior.

### 10.3 TokenRefreshService

Location:

```text
src/app/core/services/token-refresh.ts
```

This service coordinates access-token refresh requests.

Multiple eligible requests requiring refresh may
share the same in-flight refresh operation.

The resulting access token is integrated with the
current authentication state.

Refresh coordination works together with authentication
lifecycle and cross-tab session checks.

The implementation is covered by dedicated service
and interceptor tests.

### 10.4 Global Error Interceptor

Location:

```text
src/app/core/interceptors/errorInterceptor.ts
```

Responsibilities include:

- Forward successful HTTP requests and responses.
- Propagate HTTP errors.
- Propagate unexpected errors.
- Log limited HTTP error information in development.

Development logging contains:

```typescript
{
  method: request.method,
  status: error.status,
}
```

Production mode disables this explicit HTTP error logging.

The interceptor does not include the request URL,
request body, authorization headers or response
error details in its explicit log message.

The interceptor does not independently retry failed
HTTP requests.

Feature components retain responsibility for displaying
appropriate contextual errors.

The dedicated error interceptor suite contains 26 tests
covering successful responses, development logging,
production restrictions, HTTP errors, unexpected errors
and sensitive information exclusion.

## 11. Application Startup

Application startup initialization is registered using
Angular's provideAppInitializer.

The initializer invokes:

```typescript
AuthFacade.initialize()
```

During startup, the authentication workflow attempts
to restore an existing refresh-cookie session.

Successful restoration populates the authentication
store with the current session, user and roles.

Route guards wait for authentication readiness before
making navigation decisions.

```mermaid
flowchart TD
    Start["Application startup"] --> Init["Initialize AuthFacade"]
    Init --> Restore["Attempt session restoration"]
    Restore --> Result{"Session restored?"}

    Result -->|Yes| Authenticated["Authenticated state"]
    Result -->|No| Anonymous["Unauthenticated state"]

    Authenticated --> Ready["Authentication ready"]
    Anonymous --> Ready
    Ready --> Guards["Evaluate route guards"]
```

Browser acceptance testing remains required for:

- Valid sessions.
- Expired sessions.
- Revoked sessions.
- Missing refresh cookies.
- Unavailable backend services.
- Concurrent startup operations.
- Startup and logout interactions.

## 12. API Models and Communication

The frontend maintains explicit TypeScript API models.

Location:

```text
src/app/core/models/
```

Models represent:

- Authentication requests.
- Access-token responses.
- User responses.
- User-role responses.
- Authentication state.
- Administration user responses.
- Administration statistics.
- Application error information.

AuthService handles authentication, user and role
API requests.

AdminService handles administration API requests.

The exported backend API contract is maintained in:

```text
frontend/openapi.json
```

API compatibility must be reviewed when backend
request or response contracts change.

Full-stack API compatibility verification remains
scheduled for Step 23.

## 13. Route Architecture

Application routes are declared in:

```text
src/app/app.routes.ts
```

Feature components are lazy-loaded using loadComponent.

### 13.1 Route Access

| Route | Access | Guard |
|---|---|---|
| / | Redirect to dashboard | Destination guard |
| /login | Guest | guestGuard |
| /register | Guest | guestGuard |
| /dashboard | Authenticated | authGuard |
| /profile | Authenticated | authGuard |
| /admin | Administrator | authGuard + roleGuard |
| /admin/users | Administrator | authGuard + roleGuard |
| Supported error routes | Public | None |
| Unknown routes | Public 404 page | None |

### 13.2 Route Hierarchy

```mermaid
flowchart TD
    Root["Angular Router"] --> Guest["Guest routes"]
    Root --> Protected["Protected AppLayout"]
    Root --> Errors["Public error pages"]

    Guest --> Login["Login"]
    Guest --> Register["Register"]

    Protected --> Workspace["Workspace"]
    Protected --> Admin["Administration"]

    Workspace --> Dashboard["Dashboard"]
    Workspace --> Profile["Profile"]

    Admin --> Stats["Admin Dashboard"]
    Admin --> Users["Admin Users"]
```

The protected layout applies authGuard to parent
and child navigation.

Administration routes additionally declare role
requirements through route data.

```typescript
data: {
  roles: ['admin']
}
```

### 13.3 Authentication Readiness

Location:

```text
src/app/core/guards/auth-ready.ts
```

Guard evaluation waits until:

- Authentication initialization is completed.
- Authentication is no longer loading.
- Authentication is no longer busy.

This reduces premature navigation decisions during
session restoration and authentication operations.

### 13.4 Authentication Guard

The authentication guard protects routes requiring
an authenticated session.

Unauthenticated users are redirected to login.

The requested route is preserved as a return URL
for subsequent validation.

### 13.5 Guest Guard

The guest guard protects login and registration routes
from already authenticated users.

Authenticated users are redirected to the dashboard.

### 13.6 Role Guard

The role guard checks required roles declared in
route configuration after authentication readiness.

Implemented behavior:

- Unauthenticated users are redirected to login.
- Missing role configuration is rejected.
- Empty role arrays are rejected.
- Invalid role configuration is rejected.
- Users without a required role receive a redirect
  to the 403 error page.
- Users satisfying at least one required role may proceed.

The guard uses current frontend role information.

Backend authorization remains independently responsible
for validating access to protected API resources.

### 13.7 Automated Guard Verification

The guard test suite contains 17 tests.

| Category | Tests |
|---|---:|
| Authentication guard | 3 |
| Guest guard | 3 |
| Role guard | 8 |
| Authentication readiness | 3 |
| Total | 17 |

## 14. Safe Return URL Validation

Location:

```text
src/app/core/utils/return-url.ts
```

Post-login navigation uses an explicit internal
route allowlist.

Allowed destinations:

- /dashboard
- /profile
- /admin
- /admin/users

The default destination is:

```text
/dashboard
```

Missing or non-allowlisted values use the default
destination.

The current implementation rejects:

- External HTTP and HTTPS URLs.
- Protocol-relative URLs.
- Unsupported URL schemes.
- Encoded and malformed destinations.
- Non-allowlisted internal routes.
- Unexpected query strings.
- Unexpected fragments.

Return URL validation restricts navigation destinations.
Access to administration routes remains subject to
authentication and authorization checks.

The dedicated return URL suite contains 44 tests.

## 15. Dynamic Error Pages

Location:

```text
src/app/shared/pages/error-page/
```

A reusable standalone component provides error-specific
messages, icons, presentation and navigation actions.

Supported error categories:

| Category | HTTP status codes |
|---|---|
| Client errors | 400, 401, 403, 404, 405, 408, 409, 422, 429 |
| Server errors | 500, 502, 503, 504 |

The implementation uses:

- Route data.
- Angular Signals.
- Computed state.
- OnPush change detection.
- Tailwind CSS.
- Reusable SVG icons.
- Lazy-loaded components.

Unknown application routes display the 404 error page.

API failures may be handled contextually within
feature pages.

The global error interceptor does not automatically
redirect every HTTP failure to a full-page error route.

Final browser acceptance testing for all supported
error pages remains pending.

## 16. Application Layout and Navigation

Location:

```text
src/app/shared/layouts/app-layout/
```

AppLayout provides the protected application shell.

Implemented responsibilities:

- Authenticated content rendering.
- Responsive navigation.
- Header and sidebar coordination.
- Desktop sidebar collapse.
- Mobile navigation visibility.
- Dynamic page titles.
- Logout orchestration.
- Authentication-state-based navigation.
- Shared RouterOutlet integration.

### 16.1 Shared Component Responsibilities

| Component | Responsibility |
|---|---|
| AppLayout | Protected layout and navigation orchestration |
| Header | Page title, account information and logout requests |
| Sidebar | Role-aware navigation and responsive controls |
| Icon | Reusable SVG icon rendering |
| Navigation configuration | Typed navigation groups and destinations |
| RouterOutlet | Protected feature page rendering |
| AuthFacade | Authentication and session lifecycle |

### 16.2 Layout State

AppLayout maintains reactive state including:

- sidebarOpen
- sidebarCollapsed
- isDesktop
- effectiveCollapsed
- pageTitle
- isLoggingOut

The expanded desktop sidebar uses a width of 256px.

The collapsed desktop sidebar uses a width of 72px.

Mobile navigation uses the expanded presentation and
is controlled independently from desktop preferences.

The sidebar preference is persisted locally.

Authentication tokens are excluded from this preference
mechanism.

### 16.3 Navigation Configuration

Location:

```text
src/app/shared/config/navigation.config.ts
```

The navigation model supports:

- Labels.
- Route destinations.
- Icon names.
- Required roles.
- Disabled states.

Current navigation configuration:

| Group | Item | Route | Required role | Enabled |
|---|---|---|---|---|
| Workspace | Dashboard | /dashboard | None | Yes |
| Workspace | My Profile | /profile | None | Yes |
| Administration | Overview | /admin | admin | Yes |
| Administration | Users | /admin/users | admin | Yes |

Workspace navigation requires authentication.

Administration links are visible only when the current
frontend authentication state includes the admin role.

Navigation groups react to authentication and role changes.

### 16.4 Logout Workflow

The header emits a logout request to AppLayout.

AppLayout delegates authentication logout to AuthFacade.

The layout:

1. Rejects duplicate logout operations.
2. Checks authentication lifecycle busy state.
3. Marks logout as active.
4. Closes mobile navigation.
5. Executes the authentication logout workflow.
6. Navigates to the login page.
7. Maintains logout state until navigation completes.
8. Clears the logout state.

When logout fails, the navigation state carries a
logout failure indicator.

The login page displays a dismissible warning when
server-side session revocation cannot be confirmed.

Navigation cancellation and navigation errors clear
the logout operation state.

### 16.5 Layout Verification

The AppLayout test suite contains 15 tests covering:

- Initialization.
- Successful logout.
- Logout navigation.
- Mobile sidebar cleanup.
- Authentication busy-state protection.
- Duplicate logout prevention.
- Pending logout state.
- Pending navigation state.
- Logout failure warnings.
- Navigation errors and cancellation.

Server-side session revocation is independently tested
by the backend regression suite.

### 16.6 Sidebar Verification

The Sidebar test suite contains 31 tests covering:

- Initialization.
- Authentication state.
- Regular user navigation.
- Administrator navigation.
- Dynamic role assignment and revocation.
- Unknown and duplicate roles.
- Account role labels.
- User initials.
- Sidebar interaction events.
- Collapsed input behavior.

Frontend role changes are simulated in unit tests.

Actual propagation of backend role changes requires
full-stack integration verification.

## 17. Authentication UI

### 17.1 Login Page

Location:

```text
src/app/features/auth/pages/login/
```

Route:

```text
/login
```

The login page uses Reactive Forms and Angular Signals.

Implemented behavior:

- Email and password validation.
- Password visibility control.
- Contextual authentication errors.
- Submission state.
- Authentication loading-state protection.
- Duplicate submission prevention.
- Authentication facade integration.
- Safe return URL validation.
- Successful login navigation.
- Password cleanup after successful authentication.
- Session-change handling.
- Logout failure warning.
- Lifecycle-aware subscription cleanup.

The login page test suite contains 35 tests.

The tests verify form validity, credential submission,
successful authentication, safe redirects, failure
handling and lifecycle cleanup.

### 17.2 Registration Page

Location:

```text
src/app/features/auth/pages/register/
```

Route:

```text
/register
```

Implemented behavior:

- Email validation.
- Required password validation.
- Minimum registration password length of 15 Unicode code points. Login still accepts existing passwords.
- Maximum registration password length of 128 Unicode code points. A common_password error displays a local message.
- Password confirmation validation.
- Password length feedback.
- Independent password visibility controls.
- Registration payload preparation.
- Submission state.
- Duplicate submission prevention.
- Authentication busy-state handling.
- Contextual registration errors.
- Registration success state.
- Form cleanup after success.
- Navigation to login.
- Lifecycle-aware subscription cleanup.

Password confirmation is used for frontend validation
and is excluded from the backend registration request.

Password length feedback describes the current password
length. It does not establish actual password strength.

The registration page test suite contains 47 tests.

The tests cover form boundaries, password confirmation,
submission handling, successful registration, errors
and lifecycle cleanup.

## 18. User Dashboard

Location:

```text
src/app/features/dashboard/pages/dashboard/
```

Route:

```text
/dashboard
```

The dashboard provides an authenticated workspace
overview.

Displayed information includes:

- Account email.
- Session status.
- Account active or inactive status.
- Account creation date.
- Assigned roles.
- Profile quick link.
- Role-aware administration quick link.

The dashboard reads authentication state from AuthFacade.

Quick navigation links are derived from the shared
navigation configuration.

The component uses OnPush change detection, Angular
Signals and reusable shared icons.

Final dashboard browser acceptance testing remains pending.

## 19. User Profile

Location:

```text
src/app/features/profile/pages/profile/
```

Route:

```text
/profile
```

The profile page provides a read-only representation
of the authenticated user's account.

Displayed information includes:

- User ID.
- Email address.
- Account creation date.
- Account active or inactive status.
- Assigned roles.
- Account initials.

User information is obtained through AuthFacade.

Profile editing, password changes and account deletion
are outside the current v1 scope.

Final profile acceptance testing remains pending.

## 20. Administration Dashboard

Location:

```text
src/app/features/admin/dashboard/
```

Route:

```text
/admin
```

Required role:

```text
admin
```

Backend endpoint:

```http
GET /api/v1/admin/stats
```

The administration dashboard retrieves statistics
through AdminService.

Displayed statistics:

- Total users.
- Active users.
- Administrator users.

### 20.1 Component State

- stats: current statistics or null.
- isLoading: request loading state.
- error: contextual request error.

Implemented behavior:

- Administrator-state checks.
- Duplicate request prevention while loading.
- A 15-second request timeout.
- Lifecycle-aware subscription cleanup.
- HTTP 403-specific error messaging.
- General API failure handling.

Statistics are displayed only when the current frontend
state still indicates administrator access.

Backend permissions remain independently enforced.

Detailed administration dashboard behavior will be
verified during Step 23.

## 21. Administration Users

Location:

```text
src/app/features/admin/users/
```

Route:

```text
/admin/users
```

Required role:

```text
admin
```

Backend endpoint:

```http
GET /api/v1/admin/users
```

The administration users page provides read-only access
to registered users.

### 21.1 Displayed Information

- User email.
- Account active or inactive status.

### 21.2 Pagination

Pagination uses backend limit and offset parameters.

The frontend displays 20 records per page.

An additional record is requested to determine whether
another page is available.

Example:

```http
GET /api/v1/admin/users?limit=21&offset=0
```

When 21 records are returned:

- Display the first 20 records.
- Enable the next-page navigation control.
- Exclude the additional record from the current page.

### 21.3 Filtering

Implemented filters include:

- Case-insensitive email search.
- All account statuses.
- Active accounts.
- Inactive accounts.

Filtering and search operate on the loaded page.

Global server-side filtering and search are outside
the current implementation.

### 21.4 Component State

- users: current page of users.
- isLoading: loading state.
- error: contextual request error.
- offset: current API offset.
- hasNext: next-page availability.
- search: email search value.
- status: selected account status.

Computed state includes:

- Current page number.
- Filtered users.

Implemented behavior:

- Administrator-state checks.
- Previous and next page navigation.
- Duplicate request prevention while loading.
- A 15-second request timeout.
- Lifecycle-aware subscription cleanup.
- Permission-specific error messages.
- General API failure handling.

User creation, editing, deletion, activation changes
and role management are outside the current v1 scope.

Detailed administration user listing, pagination
and filtering acceptance testing remains pending.

## 22. State Management Strategy

The application uses Angular Signals for synchronous
reactive state and RxJS for asynchronous workflows.

### 22.1 Application-Level State

Centralized authentication state is maintained in AuthStore.

Authentication state is consumed through AuthFacade
where appropriate.

Application-level state includes:

- Current user.
- Current access token.
- Current roles.
- Authentication status.
- Authentication-derived permissions.

### 22.2 Feature-Level State

Feature-specific state remains local to feature components.

Examples include:

- Admin statistics.
- User listings.
- Pagination.
- Search and filtering.
- Loading indicators.
- Form state.
- Contextual errors.

A separate global NgRx store is unnecessary for the
current application scope.

The existing Signals-based architecture remains suitable
for v1.0.0.

## 23. Security Boundaries

The FastAPI backend is the authoritative authentication
and authorization boundary.

### 23.1 Frontend Security Responsibilities

- In-memory access-token handling.
- Browser-managed refresh cookies.
- Authentication and role guards.
- Authentication readiness checks.
- Restricted token attachment destinations.
- Restricted automatic request retries.
- Authentication lifecycle coordination.
- Cross-tab session coordination.
- Safe internal return URL validation.
- Contextual error handling.
- Restricted HTTP error logging.
- Role-aware navigation.
- Authentication form validation.

### 23.2 Backend Security Responsibilities

- Credential validation.
- Password hashing and verification.
- JWT signature and claim validation.
- Session validation.
- Refresh token rotation.
- Refresh token reuse detection.
- Session revocation.
- CSRF validation.
- Trusted-origin validation.
- Rate limiting.
- Role-based authorization.
- Database access control.

Frontend navigation restrictions can be bypassed by
direct API requests.

Every protected backend endpoint must independently
validate access permissions.

### 23.3 Security Limitations

- Browser APIs are simulated in frontend unit tests.
- Real multi-tab behavior requires integration testing.
- Client-side state may become temporarily outdated
  after backend role changes.
- Production cookie and HTTPS configuration remain
  subject to deployment verification.
- In-memory access tokens remain exposed to malicious
  JavaScript executing in the same application context.
- The current npm audit result applies to the dependency
  state at the time of execution.

OWASP Top 10, ASVS and the OWASP Cheat Sheet Series
serve as security references.

No formal OWASP compliance claim is made.

## 24. Frontend Automated Testing

Step 22 was completed on December 12, 2026.

The frontend verification changes were merged through
PR #15.

### 24.1 Testing Technology

- Angular Testing Utilities.
- Angular TestBed.
- Vitest.
- jsdom.
- RxJS observables and subjects.
- Mocked dependencies.
- Simulated browser APIs.
- Controlled timers.

Tests are maintained alongside their corresponding
services, utilities and components.

### 24.2 Latest Verification Results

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

These are the reported development verification results
from December 12, 2026.

### 24.3 Authentication Core Test Files

| Test file | Responsibility |
|---|---|
| auth.store.spec.ts | Authentication state and role normalization |
| auth.service.spec.ts | Authentication API communication |
| admin.service.spec.ts | Administration API communication |
| auth.facade.spec.ts | Authentication orchestration |
| auth-lifecycle.service.spec.ts | Authentication lifecycle coordination |
| token-refresh.spec.ts | Refresh request coordination |
| auth-tab.spec.ts | Cross-tab session coordination |
| auth.interceptor.spec.ts | Token attachment |
| refresh.interceptor.spec.ts | Automatic refresh and retries |
| api-url.util.spec.ts | API destination validation |
| auth-guards.spec.ts | Authentication and authorization guards |
| return-url.spec.ts | Safe internal return URLs |
| errorInterceptor.spec.ts | HTTP error propagation and logging |

### 24.4 Feature and Shared Component Tests

| Component | Test file |
|---|---|
| Application | app.spec.ts |
| Login | login.spec.ts |
| Registration | register.spec.ts |
| User dashboard | dashboard.spec.ts |
| User profile | profile.spec.ts |
| Administration dashboard | dashboard.spec.ts |
| Administration users | users.spec.ts |
| AppLayout | app-layout.spec.ts |
| Header | header.spec.ts |
| Sidebar | sidebar.spec.ts |
| Icon | icon.spec.ts |

The two dashboard specification files are located in
their respective feature directories.

### 24.5 Step 22 Test Expansion

| Verification area | Tests in updated suite | Net new tests |
|---|---:|---:|
| AuthTabService | 13 | 13 |
| Route guards | 17 | 17 |
| Safe return URL | 44 | 44 |
| Global error interceptor | 26 | 26 |
| Login behavior | 35 | 34 |
| Registration behavior | 47 | 46 |
| Logout behavior | 15 | 14 |
| Role-based sidebar | 31 | 30 |
| Total | 228 | 224 |

The difference between suite totals and net new tests
results from replacing four existing component creation
tests.

### 24.6 Test Progress

| Verification stage | Passing tests |
|---|---:|
| Initial baseline | 298 |
| Cross-tab coordination | 311 |
| Route guards | 328 |
| Safe return URL | 372 |
| Global error interceptor | 398 |
| Login behavior | 432 |
| Registration behavior | 478 |
| Logout behavior | 492 |
| Role-based navigation | 522 |

Net increase: 224 frontend tests.

### 24.7 Running Frontend Tests

From the frontend directory:

```bash
npm test -- --watch=false
```

Run a specific test suite:

```bash
npm test -- --watch=false \
  --include=src/app/core/services/auth-tab.spec.ts
```

The isolated frontend unit tests do not require running
backend infrastructure.

### 24.8 TypeScript Verification

Application compilation:

```bash
npx tsc --noEmit -p tsconfig.app.json
```

Test compilation:

```bash
npx tsc --noEmit -p tsconfig.spec.json
```

Both checks passed in the December 12 verification run.

### 24.9 Dependency Audit

```bash
npm audit
```

The December 12 audit reported:

```text
found 0 vulnerabilities
```

This result does not establish complete application
security.

Final dependency and application security review
remains scheduled for Step 24.

### 24.10 Verification Limitations

The automated test baseline covers specified service,
utility and component behavior.

Some dashboard, profile and administration component
tests remain basic creation tests.

Detailed administration page behavior has been assigned
to Step 23 integration and acceptance testing.

Real browser cookie handling, cross-tab coordination,
responsive navigation and production deployment require
separate acceptance verification.

## 25. Production Build

Run from the frontend directory:

```bash
npm run build -- --configuration production
```

### 25.1 Latest Production Build

Reported on December 12, 2026.

| Initial bundle | Raw size | Estimated transfer size |
|---|---:|---:|
| Main JavaScript | 303.69 kB | 82.07 kB |
| Styles | 26.43 kB | 4.98 kB |
| Total | 330.12 kB | 87.05 kB |

Generation time: 6.801 seconds.

### 25.2 Lazy-Loaded Bundles

| Feature | Raw size | Estimated transfer size |
|---|---:|---:|
| Application layout | 18.62 kB | 4.77 kB |
| Registration | 13.02 kB | 3.77 kB |
| Login | 10.51 kB | 3.47 kB |
| Administration users | 6.26 kB | 2.12 kB |
| Dashboard chunk 1 | 6.14 kB | 1.78 kB |
| Dashboard chunk 2 | 4.16 kB | 1.46 kB |
| Profile | 3.81 kB | 1.41 kB |
| Dynamic error page | 3.75 kB | 1.32 kB |

Shared supporting chunks are omitted from the table.

The successful build establishes that the production
bundle can be generated.

Actual loading performance, production compression
and deployed browser behavior remain subject to
deployment verification.

### 25.3 Build Output

```text
frontend/dist/frontend/
```

## 26. Development and Production Configuration

### 26.1 Local Development

Install frontend dependencies from the lockfile:

```bash
npm ci
```

Start the Angular development server:

```bash
npm start
```

Typical local development endpoints:

| Service | Address |
|---|---|
| Angular | http://localhost:4200 |
| FastAPI | http://localhost:8000 |

The development environment must use the configured
backend API URL and compatible trusted origins.

### 26.2 Production Environment

The production environment uses the relative API base:

```typescript
export const environment = {
  production: true,
  apiUrl: '/api/v1',
};
```

Production deployment is expected to route API requests
to FastAPI through the selected deployment configuration.

### 26.3 Pending Production Deployment

- Multi-stage frontend Dockerfile.
- Nginx configuration.
- Angular client-side routing fallback.
- Backend API reverse proxy configuration.
- Production HTTPS configuration.
- Cache and security header review.
- Container health checks.
- Full-stack Docker Compose integration.
- CI production build verification.
- Production browser acceptance testing.

Deployment implementation remains scheduled for Step 25.

## 27. Implementation Status

### 27.1 Completed Implementation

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
- [x] Safe return URL validation.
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

### 27.2 Completed Automated Verification

- [x] Authentication state tests.
- [x] Authentication service tests.
- [x] Administration service tests.
- [x] Authentication facade tests.
- [x] Authentication lifecycle tests.
- [x] Token refresh tests.
- [x] Authentication interceptor tests.
- [x] Refresh interceptor tests.
- [x] API URL validation tests.
- [x] AuthTabService tests.
- [x] Authentication, guest and role guard tests.
- [x] Safe return URL tests.
- [x] Global error interceptor tests.
- [x] Login behavior tests.
- [x] Registration behavior tests.
- [x] Logout behavior tests.
- [x] Role-based sidebar tests.
- [x] Application TypeScript compilation.
- [x] Test TypeScript compilation.
- [x] Complete frontend regression suite.
- [x] Angular production build.
- [x] npm dependency audit.
- [x] Frontend verification merged through PR #15.

### 27.3 Pending Integration Verification

- [ ] Authentication lifecycle integration testing.
- [ ] Browser refresh cookie verification.
- [ ] Real cross-tab session coordination.
- [ ] Concurrent browser authentication operations.
- [ ] Dashboard acceptance testing.
- [ ] Profile acceptance testing.
- [ ] Admin statistics acceptance testing.
- [ ] Admin user listing acceptance testing.
- [ ] Admin pagination and filtering acceptance testing.
- [ ] Direct API authorization verification.
- [ ] Backend role-change propagation.
- [ ] Responsive layout regression testing.
- [ ] Dynamic error page acceptance testing.
- [ ] Backend interruption and recovery testing.
- [ ] Final security verification.
- [ ] Production deployment verification.

## 28. Current Development Checkpoint

Date: December 12, 2026.

The planned v1 frontend features are implemented.

Step 22 frontend automated verification is completed
and merged through PR #15.

Current project verification baseline:

- 33 passing backend tests.
- 522 passing frontend tests.
- 555 passing automated tests in total.
- 24 frontend test files.
- Successful TypeScript application compilation.
- Successful TypeScript test compilation.
- Successful Angular production build.
- Zero vulnerabilities reported by npm audit.

The current development task is documentation
synchronization.

The next development phase is Step 23, full-stack
integration testing.

Additional frontend features and unnecessary architecture
changes are outside the current v1 completion scope.

## 29. Related Documentation

- [Backend Architecture](backend-architecture.md)
- [Database Design](../database/database-design.md)
- [Authentication](../security/authentication.md)
- [Authorization](../security/authorization.md)
- [Security Testing](../security/security-testing.md)
- [Project Roadmap](../../TODO.md)
- [Project README](../../README.md)
