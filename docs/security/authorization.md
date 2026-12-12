
# Role-Based Access Control (RBAC)

**Last updated:** December 12, 2026

**API version:** 0.1.0

**Target application release:** v1.0.0

**Status:** Backend and frontend authorization features
are implemented.

Backend regression verification reported 33 passing tests,
including seven dedicated RBAC tests.

Frontend automated verification was completed through PR #15,
with 522 passing tests across 24 specification files.

Full-stack authorization acceptance testing and production
security verification remain pending.

## 1. Overview

Auth Practice implements role-based access control to
restrict application functionality according to authenticated
user permissions.

The authorization architecture includes:

- Database-backed role definitions.
- User-role associations.
- Default role assignment during registration.
- Server-side authorization dependencies.
- Protected administration endpoints.
- Role-aware frontend authentication state.
- Authentication and authorization route guards.
- Role-based navigation.
- Permission-specific error handling.
- Automated authorization regression tests.

PostgreSQL maintains authoritative role assignments.

FastAPI enforces access permissions for protected
backend endpoints.

Angular consumes role information to manage navigation
and feature presentation.

## 2. Authorization Principles

- Least-privilege access control.
- Deny access when required permissions are absent.
- Server-side authorization enforcement.
- Database-backed permission validation.
- Explicit role requirements.
- Separation of authentication and authorization.
- Defense in depth.
- Restricted exposure of sensitive information.
- Consistent authorization error responses.
- Automated access-control verification.

Authorization decisions must use trusted backend state.

Role information supplied by a client must not
independently grant backend permissions.

## 3. Authentication and Authorization

Authentication establishes the identity and validity
of an application session.

Authorization determines which operations an
authenticated account may perform.

| Concept | Responsibility |
|---|---|
| Authentication | Validate identity and session |
| Authorization | Determine permitted operations |
| RBAC | Associate permissions with assigned roles |
| Frontend route guards | Control application navigation |
| Backend dependencies | Enforce protected API access |

An authenticated user may still lack the permissions
required for a particular protected operation.

## 4. Supported Roles

Backend role definitions are maintained in:

```text
backend/app/core/roles.py
```

The current application supports two roles.

| Backend role | Frontend representation | Responsibility |
|---|---|---|
| USER | user | Standard authenticated workspace access |
| ADMIN | admin | Access to protected administration features |

Backend role names use uppercase values.

Frontend role names are normalized to lowercase.

A user may have multiple assigned roles.

The current authorization model permits access when
the account satisfies at least one explicitly allowed
role.

Role hierarchies and configurable fine-grained permissions
are outside the current v1 scope.

## 5. Default Role Assignment

Registration assigns the USER role to newly created
accounts.

The registration service performs user creation and
default role assignment within the same database
transaction.

The public registration request does not expose
administrative role assignment.

### 5.1 Registration Workflow

```mermaid
flowchart TD
    Request["Registration request"] --> Validate["Validate account data"]
    Validate --> User["Create user account"]
    User --> Role["Assign USER role"]
    Role --> Commit["Commit transaction"]
    Commit --> Response["Return user response"]
```

### 5.2 Role Seeding

Default roles are initialized through:

```text
backend/app/db/seed_roles.py
```

Run from the backend directory after applying
database migrations:

```bash
python -m app.db.seed_roles
```

The seed operation initializes USER and ADMIN
role definitions.

Creating an ADMIN role definition does not grant
administrative permissions to existing accounts.

Administrative role assignment must occur through
an authorized operational process.

Public role-management endpoints are outside the
current v1 scope.

## 6. Database Authorization Model

The authorization model uses three principal
database tables.

| Table | Responsibility |
|---|---|
| users | Registered account identity and activation state |
| roles | Role definitions |
| user_roles | User-to-role associations |

### 6.1 Entity Relationships

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : defines

    USERS {
        uuid id PK
        varchar email UK
        boolean is_active
    }

    ROLES {
        uuid id PK
        varchar name UK
    }

    USER_ROLES {
        uuid user_id PK,FK
        uuid role_id PK,FK
    }
```

The diagram shows the fields relevant to authorization.
The complete physical schema is documented separately.

### 6.2 Relationship Integrity

The user_roles table uses a composite primary key:

```sql
PRIMARY KEY (user_id, role_id)
```

This prevents duplicate assignment of the same role
to the same user.

Foreign keys enforce associations between existing
users and roles.

Deleting an associated user or role removes its
corresponding user-role assignments through cascading
foreign keys.

See [Database Design](../database/database-design.md)
for complete schema information.

## 7. Backend Authorization Architecture

Implementation:

```text
backend/app/api/authorization.py
```

Backend authorization uses FastAPI dependency injection.

### 7.1 Authorization Dependencies

| Dependency | Responsibility |
|---|---|
| get_current_user | Validate the caller's identity and session |
| get_user_roles | Retrieve current database role assignments |
| require_roles | Require at least one permitted role |
| require_admin | Require the ADMIN role |
| require_user | Require USER or ADMIN |

### 7.2 Authentication Prerequisite

Role-protected endpoints depend on get_current_user.

The authentication dependency verifies:

- Bearer authentication credentials.
- JWT signature and required claims.
- Session existence.
- Session ownership.
- Session expiration.
- Session revocation status.
- User existence.
- User activation status.

Authorization proceeds only after authentication
validation succeeds.

### 7.3 Role Retrieval

The get_user_roles function retrieves current role
names using the relationship between roles and
user_roles.

The implementation returns a set of role names.

Role information is retrieved from PostgreSQL
during authorization.

This ensures backend permission decisions reflect
current database role assignments.

### 7.4 Role Requirement Dependency

The require_roles function creates a reusable
authorization dependency.

It accepts one or more permitted RoleName values.

An empty allowed-role configuration raises ValueError.

When the dependency executes, it:

1. Retrieves the authenticated user.
2. Loads the user's current database roles.
3. Determines whether an allowed role is present.
4. Returns the authenticated user when permitted.
5. Raises HTTP 403 when permission is insufficient.

The permission check uses set intersection.

```python
if not user_roles.intersection(allowed_roles):
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Insufficient permissions",
    )
```

### 7.5 Predefined Role Requirements

The application defines:

```python
require_admin = require_roles(RoleName.ADMIN)

require_user = require_roles(
    RoleName.USER,
    RoleName.ADMIN,
)
```

The require_user dependency explicitly permits both
USER and ADMIN.

The require_admin dependency permits ADMIN only.

## 8. Backend Authorization Workflow

```mermaid
flowchart TD
    Request["Protected API request"] --> Auth["Validate authentication"]

    Auth --> Valid{"Valid identity and session?"}
    Valid -->|No| Unauthorized["HTTP 401"]
    Valid -->|Yes| Roles["Retrieve database roles"]

    Roles --> Allowed{"Required role present?"}
    Allowed -->|No| Forbidden["HTTP 403"]
    Allowed -->|Yes| Endpoint["Execute protected endpoint"]
```

Backend authorization is enforced before protected
endpoint execution.

Frontend navigation state does not determine whether
the backend authorizes a request.

## 9. Endpoint Authorization Matrix

API base path:

```text
/api/v1
```

| Method | Endpoint | Required access |
|---|---|---|
| POST | /auth/register | Public, rate-limited |
| POST | /auth/login | Public, rate-limited |
| POST | /auth/refresh | Valid refresh session and CSRF validation |
| POST | /auth/logout | CSRF validation and refresh cookie when present |
| GET | /auth/me | Valid authenticated session |
| GET | /users/me/roles | Valid authenticated session |
| GET | /admin/users | ADMIN role |
| GET | /admin/stats | ADMIN role |

### 9.1 Protected Endpoint Access

| Caller | Current user | Current roles | Admin users | Admin statistics |
|---|---|---|---|---|
| Anonymous | Denied | Denied | Denied | Denied |
| Authenticated USER | Allowed | Allowed | Denied | Denied |
| Authenticated ADMIN | Allowed | Allowed | Allowed | Allowed |
| Inactive account | Denied | Denied | Denied | Denied |
| Revoked session | Denied | Denied | Denied | Denied |

The matrix describes the intended backend behavior.

An account must maintain a valid authenticated session
even when it has administrative role assignments.

## 10. Current User Roles Endpoint

Implementation:

```text
backend/app/api/v1/routes/users.py
```

Endpoint:

```http
GET /api/v1/users/me/roles
```

The endpoint requires valid Bearer authentication.

It returns the current user's assigned roles.

Example response:

```json
{
  "user_id": "00000000-0000-4000-8000-000000000001",
  "roles": ["USER", "ADMIN"]
}
```

The endpoint provides role information for frontend
navigation and presentation.

Backend role validation remains independently enforced
on protected endpoints.

The client cannot use this response to modify server-side
role assignments.

## 11. Administration API Authorization

Implementation:

```text
backend/app/api/v1/routes/admin.py
```

The administration router applies require_admin
at the router level:

```python
router = APIRouter(
    prefix="/admin",
    tags=["Administration"],
    dependencies=[Depends(require_admin)],
)
```

Both implemented administration endpoints therefore
require administrative authorization.

### 11.1 Admin User Listing

Endpoint:

```http
GET /api/v1/admin/users
```

Required role:

```text
ADMIN
```

The endpoint provides read-only user information.

Supported query parameters:

| Parameter | Default | Enforced behavior |
|---|---:|---|
| limit | 50 | Clamped to the range 1–100 |
| offset | 0 | Clamped to a non-negative value |

The current implementation clamps numeric parameters
to their permitted ranges.

User ordering uses account creation timestamp and
user ID.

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

The response excludes:

- Password hashes.
- Refresh secrets.
- Session hashes.
- Internal session records.
- JWT signing keys.

### 11.2 Admin Statistics

Endpoint:

```http
GET /api/v1/admin/stats
```

Required role:

```text
ADMIN
```

Example response:

```json
{
  "total_users": 100,
  "active_users": 85,
  "admin_users": 3
}
```

| Field | Responsibility |
|---|---|
| total_users | Count registered accounts |
| active_users | Count active accounts |
| admin_users | Count distinct users assigned ADMIN |

The administrator count includes users assigned
the ADMIN role regardless of account activation
status.

Statistics are calculated through separate database
aggregate queries.

### 11.3 Administration Scope

The current administration API is read-only.

The following operations remain outside v1:

- Administrative user creation.
- User editing.
- User deletion.
- Account activation changes.
- Account suspension.
- Role assignment.
- Role removal.
- Session management for other users.

## 12. Frontend Authorization Architecture

Main implementation location:

```text
frontend/src/app/
```

The Angular frontend consumes authentication state
and role information to control feature navigation
and presentation.

### 12.1 Relevant Components

| Component | Responsibility |
|---|---|
| AuthStore | Maintain user and role state |
| AuthFacade | Provide centralized authentication state |
| AuthService | Retrieve current user and role information |
| AdminService | Administration API communication |
| authGuard | Protect authenticated routes |
| guestGuard | Restrict guest-only routes |
| roleGuard | Enforce frontend route role requirements |
| AppLayout | Protected application shell |
| Sidebar | Role-based navigation |
| Dashboard | Role-aware workspace actions |
| AdminDashboard | Display authorized administration statistics |
| AdminUsers | Display authorized user listings |

Backend access controls remain authoritative.

## 13. Frontend Authorization State

Implementation:

```text
frontend/src/app/core/stores/auth.store.ts
```

AuthStore maintains:

- Access token.
- Current user.
- Assigned roles.
- Authentication status.

Computed authentication state includes:

- isAuthenticated.
- isAdmin.
- isLoading.
- isInitialized.

Administrator state requires:

- A valid local authenticated state.
- The admin role in the current frontend role state.

Feature components consume authorization-derived
state through AuthFacade where appropriate.

Frontend state may become temporarily outdated when
backend role assignments change.

Protected API requests still undergo backend
authorization validation.

## 14. Role Name Normalization

Backend role names use uppercase values.

The Angular authentication store normalizes received
role names to lowercase.

| Backend value | Frontend value |
|---|---|
| USER | user |
| ADMIN | admin |

The frontend role guard and navigation configuration
use lowercase role requirements.

Example route configuration:

```typescript
data: {
  roles: ['admin']
}
```

Role normalization improves consistency across
frontend authorization checks.

It does not alter persisted database roles.

Normalization and frontend authentication state are
covered by the AuthStore verification suite.

## 15. Angular Route Guards

Implementation:

```text
frontend/src/app/core/guards/
```

### 15.1 Implemented Guards

| File | Responsibility |
|---|---|
| auth-ready.ts | Wait for authentication readiness |
| auth.guard.ts | Protect authenticated routes |
| guest.guard.ts | Restrict guest-only routes |
| role.guard.ts | Validate required frontend roles |

### 15.2 Authentication Readiness

The shared waitForAuthReady function waits until:

- Authentication initialization is completed.
- Authentication is no longer loading.
- Authentication is no longer busy.

This reduces premature authorization decisions during
session restoration and authentication operations.

### 15.3 Authentication Guard

The authentication guard permits navigation when
the current user is authenticated.

Unauthenticated navigation redirects to login.

The requested protected route is preserved through
a returnUrl query parameter.

The login page validates that return URL before
using it.

### 15.4 Guest Guard

The guest guard permits unauthenticated access
to login and registration.

Authenticated users are redirected to the dashboard.

### 15.5 Role Guard

The role guard retrieves required roles from
the route data.

The guard:

1. Waits for authentication readiness.
2. Redirects unauthenticated users to login.
3. Validates the required-role configuration.
4. Checks whether the user has at least one
   required role.
5. Permits or denies navigation.

Missing, empty or malformed role configurations
are rejected.

Users with insufficient roles are redirected to:

```text
/403
```

### 15.6 Role Guard Workflow

```mermaid
flowchart TD
    Route["Role-protected route"] --> Ready["Wait for authentication readiness"]
    Ready --> Auth{"Authenticated?"}

    Auth -->|No| Login["Redirect to login"]
    Auth -->|Yes| Config{"Valid role configuration?"}

    Config -->|No| Forbidden["Redirect to 403"]
    Config -->|Yes| Role{"Required role present?"}

    Role -->|No| Forbidden
    Role -->|Yes| Allow["Allow navigation"]
```

Frontend route guards control application navigation.

Backend dependencies independently enforce permissions
when the frontend requests protected resources.

## 16. Frontend Route Access Matrix

| Route | Required access | Guard |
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

The protected application layout applies authentication
requirements to its child routes.

Administration feature routes additionally require
the admin role.

## 17. Safe Return URL Validation

Implementation:

```text
frontend/src/app/core/utils/return-url.ts
```

The login workflow uses an explicit internal
destination allowlist.

Allowed destinations:

- /dashboard
- /profile
- /admin
- /admin/users

The fallback destination is:

```text
/dashboard
```

Rejected destinations include:

- External HTTP and HTTPS URLs.
- Protocol-relative URLs.
- Unsupported URL schemes.
- Encoded and malformed destinations.
- Non-allowlisted internal routes.
- Unexpected query parameters.
- Unexpected fragments.

An allowlisted destination does not independently
grant permission to access that route.

Administrative return destinations remain subject
to role guard validation.

The return URL verification suite contains
44 passing tests.

## 18. Role-Based Navigation

Implementation:

```text
frontend/src/app/shared/config/navigation.config.ts
```

Sidebar implementation:

```text
frontend/src/app/shared/components/sidebar/
```

Navigation items support:

- Display labels.
- Route destinations.
- Icon names.
- Required roles.
- Disabled states.

### 18.1 Navigation Configuration

| Group | Item | Route | Required role |
|---|---|---|---|
| Workspace | Dashboard | /dashboard | Authenticated |
| Workspace | My Profile | /profile | Authenticated |
| Administration | Overview | /admin | admin |
| Administration | Users | /admin/users | admin |

### 18.2 Navigation Behavior

Unauthenticated users receive no protected sidebar
navigation groups.

Authenticated regular users receive workspace
navigation.

Authenticated administrators receive workspace
and administration navigation.

```mermaid
flowchart TD
    State["Authentication state"] --> Auth{"Authenticated?"}

    Auth -->|No| Hidden["Hide protected navigation"]
    Auth -->|Yes| Workspace["Show workspace navigation"]

    Workspace --> Admin{"Admin role present?"}
    Admin -->|Yes| AdminLinks["Show administration links"]
    Admin -->|No| WorkspaceOnly["Keep workspace links"]
```

### 18.3 Dynamic Role Changes

Navigation groups are derived from reactive role state.

When the frontend role state changes:

- Newly available administration links can appear.
- Administration links can disappear after role removal.
- Empty navigation groups are removed.
- Account role labels update.

Duplicate roles do not create duplicate navigation
items.

Unknown roles do not independently grant administrative
navigation access.

The sidebar suite contains 31 passing tests.

These tests simulate frontend role-state changes.

Actual synchronization of database role changes to
browser state remains subject to Step 23.

## 19. Implemented Administration Features

### 19.1 Administration Dashboard

Location:

```text
frontend/src/app/features/admin/dashboard/
```

Route:

```text
/admin
```

The administration dashboard displays:

- Total users.
- Active users.
- Administrator users.

Implemented behavior includes:

- Administrator-state validation.
- Typed AdminService requests.
- Loading indicators.
- Duplicate request prevention.
- Request timeouts.
- Lifecycle-aware subscription cleanup.
- HTTP 403-specific error handling.
- Contextual error presentation.

The backend independently requires ADMIN permission
for statistics retrieval.

### 19.2 Administration User Listing

Location:

```text
frontend/src/app/features/admin/users/
```

Route:

```text
/admin/users
```

Implemented behavior includes:

- Read-only user information.
- Administrator-state validation.
- Offset-based pagination.
- Previous and next page navigation.
- Page-local email search.
- Page-local account status filtering.
- Loading and error states.
- Request timeouts.
- Lifecycle-aware subscription cleanup.

The frontend displays 20 users per page.

It requests one additional record to determine whether
another page is available.

Search and account status filtering apply to the
currently loaded page.

Global database search and server-side filtering remain
outside the current implementation.

### 19.3 User Dashboard and Profile

Authenticated users can access:

- /dashboard
- /profile

These pages display information associated with the
current authenticated account.

The dashboard includes role-aware administration
quick links.

The profile remains read-only.

Final browser acceptance testing for all protected
workspace and administration pages remains pending.

## 20. Authorization Errors

### 20.1 HTTP 401 Unauthorized

HTTP 401 indicates that valid authentication was
not established.

Examples include:

- Missing Bearer credentials.
- Invalid access token.
- Expired access token.
- Missing session.
- Revoked session.
- Expired session.
- Missing user account.
- Inactive user account.

Eligible protected GET requests may initiate
automatic access token refresh.

Automatic retries are limited to supported requests
and occur at most once.

### 20.2 HTTP 403 Forbidden

HTTP 403 indicates that the request is forbidden.

For authenticated role-protected endpoints, this
commonly means the user lacks a required role.

The backend authorization dependency returns:

```json
{
  "detail": "Insufficient permissions"
}
```

HTTP 403 responses may also originate from failed
CSRF validation or other request restrictions.

HTTP 403 does not initiate automatic access token
refresh.

### 20.3 Error Presentation

The frontend provides:

- Contextual authentication errors.
- Contextual administration permission errors.
- Dynamic error pages.
- Dedicated HTTP 403 presentation.
- Restricted development HTTP error logging.

The role guard redirects insufficient frontend
permissions to /403.

API permission failures may be displayed directly
within feature pages.

The global error interceptor propagates failures
without automatically redirecting every error to
a full-page error route.

## 21. Role Changes and Stale Frontend State

Backend permission checks use current database
role assignments.

### 21.1 Backend Role Revocation

When an authorized database operation removes
a user's ADMIN role:

- Subsequent protected administration requests
  fail authorization.
- Previously issued access tokens do not retain
  independent administrative permissions.
- The user receives HTTP 403 when current role
  requirements are not satisfied.

This behavior is covered by the backend role
revocation regression test.

### 21.2 Frontend Role State

The frontend maintains role information in memory.

A database role change does not automatically
update every open browser tab immediately.

Until role state is refreshed, the frontend may
temporarily display outdated navigation items.

The backend continues to enforce current permissions.

### 21.3 Role Change Propagation

```mermaid
sequenceDiagram
    participant UI as Angular
    participant API as FastAPI
    participant DB as PostgreSQL

    UI->>API: Administration request
    API->>DB: Retrieve current roles
    DB-->>API: ADMIN role absent
    API-->>UI: HTTP 403 Forbidden
    UI->>UI: Display permission error
```

The scenario demonstrates backend permission enforcement
even when frontend role information is outdated.

### 21.4 Future Synchronization Improvements

Possible future improvements include:

- Explicit frontend role-state refresh.
- Permission-change notifications.
- Centralized permission refresh after HTTP 403.
- Administrative role-change event propagation.
- Server-driven session security notifications.

These improvements are outside the current v1 scope
unless required to resolve a release-blocking issue.

## 22. Authorization Security Boundaries

The backend is the authoritative access-control boundary.

Every protected API endpoint must independently
validate authentication and required permissions.

### 22.1 Defense-in-Depth Model

```mermaid
flowchart TD
    User["Application user"] --> UI["Role-based navigation"]
    UI --> Guard["Angular route guards"]
    Guard --> API["FastAPI protected endpoint"]
    API --> Auth["Validate identity and session"]
    Auth --> RBAC["Validate current database roles"]
    RBAC --> Data[("Protected application data")]
```

| Layer | Responsibility |
|---|---|
| Navigation | Display relevant application features |
| Route guards | Restrict unauthorized navigation |
| Authentication dependency | Establish current authenticated identity |
| Authorization dependency | Enforce required roles |
| Database | Maintain authoritative role and session information |
| Response schemas | Restrict returned fields |

Each layer contributes to the overall access-control
architecture.

### 22.2 Direct API Requests

Users can issue API requests independently of Angular.

Removing administration links from the frontend
cannot prevent direct requests.

Backend dependencies must reject requests that do
not satisfy authentication or authorization requirements.

The backend regression suite includes direct
administration API access tests.

### 22.3 Client-Supplied Role Information

Role information supplied through request headers,
request bodies or modified frontend state is untrusted.

The backend retrieves permissions from PostgreSQL.

The dedicated forged-role regression test verifies
that forged request role information does not grant
administrative access.

## 23. Access-Control Risks and Limitations

### 23.1 Broken Access Control

Potential risks include:

- Missing authorization dependencies.
- Unprotected administration endpoints.
- Incorrect role requirements.
- Unauthorized direct API requests.
- Inconsistent access controls across new endpoints.

Every new protected endpoint requires explicit
authorization review and acceptance testing.

### 23.2 Privilege Escalation

Privilege escalation must be prevented through:

- Default USER assignment during registration.
- Restricted administrative role assignment.
- Server-side role validation.
- Untrusted client role handling.
- Least-privilege database access.

The current public registration endpoint does not
allow selection of privileged roles.

### 23.3 Object-Level Authorization

The current v1 API provides self-account endpoints
and read-only administration resources.

Future account-specific resources will require ownership
checks or explicit permission checks for individual
objects.

Role validation alone may be insufficient for
object-level access control.

This must be considered when expanding the application
beyond the current v1 scope.

### 23.4 Sensitive Information Exposure

Authorization must be combined with restricted
response schemas.

Administrative endpoints should expose only information
required for their documented functionality.

Password hashes, refresh secrets and internal session
records must remain excluded from public responses.

### 23.5 Current Limitations

- Only USER and ADMIN roles are implemented.
- Fine-grained permissions are not implemented.
- Configurable role hierarchies are not implemented.
- Public role-management endpoints are not implemented.
- Administrative endpoints are read-only.
- Frontend role state may temporarily become outdated.
- Automatic real-time backend role synchronization
  is not implemented.
- Browser administration acceptance testing remains pending.
- Production authorization configuration remains pending.
- Final security review remains pending.

## 24. Backend Authorization Verification

### 24.1 Dedicated RBAC Test Suite

Location:

```text
backend/tests/test_rbac.py
```

Latest reported execution:

December 12, 2026.

| Test | Result |
|---|---|
| test_anonymous_admin_access_denied | Passed |
| test_normal_user_cannot_access_admin | Passed |
| test_normal_user_can_get_roles | Passed |
| test_admin_can_list_users | Passed |
| test_admin_can_get_stats | Passed |
| test_role_revocation_takes_effect | Passed |
| test_forged_admin_role_in_request_denied | Passed |

Total dedicated RBAC tests: 7.

### 24.2 Related Backend Verification

Other backend suites provide complementary
authentication and session verification.

| Test area | Passed |
|---|---:|
| Login rejection | 3 |
| Rate limiting | 1 |
| Role-based authorization | 7 |
| Refresh security | 3 |
| Registration | 7 |
| Session management | 12 |
| Total | 33 |

The backend test configuration uses an HTTPS
TestClient base URL.

The latest reported backend regression run completed
with DEBUG=false.

### 24.3 Running RBAC Tests

From the backend directory, with an isolated test
database and appropriate configuration:

```bash
DEBUG=false python -m pytest tests/test_rbac.py -v
```

Run the complete backend regression suite:

```bash
DEBUG=false python -m pytest tests/ -v
```

The December 12 backend regression run reported:

```text
33 passed in 4.04s
```

Final release-candidate regression testing remains
scheduled before v1.0.0.

## 25. Frontend Authorization Verification

Step 22 frontend automated verification was completed
on December 12, 2026.

The verification changes were merged through PR #15.

### 25.1 Authentication and Role Guard Tests

Location:

```text
frontend/src/app/core/guards/auth-guards.spec.ts
```

| Category | Tests |
|---|---:|
| Authentication guard | 3 |
| Guest guard | 3 |
| Role guard | 8 |
| Authentication readiness | 3 |
| Total | 17 |

The suite verifies:

- Authenticated route access.
- Unauthenticated route rejection.
- Protected return URL preservation.
- Guest access to authentication pages.
- Authenticated guest-route rejection.
- Required-role acceptance.
- Insufficient-role rejection.
- Multiple allowed-role handling.
- Missing role configuration.
- Empty role arrays.
- Invalid role configuration.
- Authentication readiness.

### 25.2 Role-Based Navigation Tests

Location:

```text
frontend/src/app/shared/components/sidebar/sidebar.spec.ts
```

| Category | Tests |
|---|---:|
| Initialization | 2 |
| Authentication state | 3 |
| Regular user navigation | 7 |
| Administrator navigation | 5 |
| Dynamic role changes | 4 |
| Account information | 7 |
| Sidebar interactions | 3 |
| Total | 31 |

The tests verify:

- Hidden navigation for unauthenticated users.
- Workspace navigation for regular users.
- Hidden administration links for regular users.
- Administration navigation for administrators.
- Dynamic administrative role assignment.
- Dynamic administrative role revocation.
- Unknown-role handling.
- Duplicate-role handling.
- Account role labels.
- User initials.
- Sidebar interactions.

The role-based navigation tests replaced one
existing component creation test.

Net new sidebar tests: 30.

### 25.3 Safe Return URL Tests

Location:

```text
frontend/src/app/core/utils/return-url.spec.ts
```

| Category | Tests |
|---|---:|
| Allowed internal routes | 4 |
| Missing and invalid values | 4 |
| External URL protection | 8 |
| Encoded and malformed URLs | 10 |
| Non-allowlisted internal routes | 12 |
| Query strings and fragments | 6 |
| Total | 44 |

### 25.4 Additional Authorization-Related Tests

Additional frontend verification covers:

- Authentication state and role normalization.
- Authentication facade behavior.
- Administration API service behavior.
- Access token attachment.
- Restricted refresh eligibility.
- HTTP 403 refresh exclusion.
- Authentication lifecycle coordination.
- Cross-tab session coordination.
- Login navigation.
- Logout behavior.
- HTTP error propagation.
- Restricted HTTP error logging.

Detailed administration page acceptance testing
remains assigned to Step 23.

### 25.5 Running Authorization Tests

From the frontend directory:

```bash
npm test -- --watch=false \
  --include=src/app/core/guards/auth-guards.spec.ts
```

Run the sidebar suite:

```bash
npm test -- --watch=false \
  --include=src/app/shared/components/sidebar/sidebar.spec.ts
```

Run the return URL suite:

```bash
npm test -- --watch=false \
  --include=src/app/core/utils/return-url.spec.ts
```

Run the complete frontend regression suite:

```bash
npm test -- --watch=false
```

### 25.6 Latest Frontend Verification Baseline

| Metric | Result |
|---|---|
| Test files | 24 passed |
| Tests | 522 passed |
| Failed tests | 0 |
| Execution time | 14.49 seconds |
| Application TypeScript compilation | Passed |
| Test TypeScript compilation | Passed |
| Angular production build | Passed |
| npm audit | 0 vulnerabilities reported |

These results were reported on December 12, 2026.

## 26. Authorization Acceptance Testing

### 26.1 Completed Backend Development Verification

- [x] Reject anonymous administration requests.
- [x] Reject standard-user administration requests.
- [x] Permit authenticated current-role retrieval.
- [x] Permit authorized administrator user listing.
- [x] Permit authorized administrator statistics.
- [x] Enforce administrative role revocation.
- [x] Reject forged request role information.
- [x] Verify backend authentication regression tests.
- [x] Verify database-backed session revocation.
- [x] Run backend regression tests with DEBUG=false.

### 26.2 Completed Frontend Automated Verification

- [x] Authentication guard acceptance and rejection.
- [x] Guest guard acceptance and rejection.
- [x] Role guard acceptance and rejection.
- [x] Authentication readiness handling.
- [x] Missing role configuration rejection.
- [x] Invalid role configuration rejection.
- [x] Safe return URL validation.
- [x] Regular user navigation.
- [x] Administrator navigation.
- [x] Unauthenticated navigation restrictions.
- [x] Dynamic frontend role assignment handling.
- [x] Dynamic frontend role revocation handling.
- [x] Unknown-role handling.
- [x] Duplicate-role handling.
- [x] Contextual HTTP error propagation.
- [x] HTTP 403 refresh exclusion.
- [x] Complete frontend regression suite.
- [x] TypeScript application compilation.
- [x] TypeScript test compilation.
- [x] Angular production build.

### 26.3 Pending Full-StackAuthorization Verification

- [ ] Verify actual browser guest-route restrictions.
- [ ] Verify authenticated workspace access.
- [ ] Verify regular-user administration route rejection.
- [ ] Verify administrator route access.
- [ ] Verify direct protected URL navigation.
- [ ] Verify direct unauthorized API requests.
- [ ] Verify actual database role revocation.
- [ ] Verify stale frontend role-state behavior.
- [ ] Verify role changes across browser sessions.
- [ ] Verify administration statistics rendering.
- [ ] Verify administration user listing.
- [ ] Verify administration pagination.
- [ ] Verify page-local search and filtering.
- [ ] Verify permission-specific error presentation.
- [ ] Verify loading and empty states.
- [ ] Verify responsive role-based navigation.

### 26.4 Pending Security Verification

- [ ] Review all endpoint authorization requirements.
- [ ] Review authentication and authorization dependencies.
- [ ] Review potential privilege escalation.
- [ ] Review account-state enforcement.
- [ ] Review current database role retrieval.
- [ ] Review object-level authorization requirements.
- [ ] Review administration response schemas.
- [ ] Review sensitive information exposure.
- [ ] Review production database permissions.
- [ ] Run final release-candidate security regression tests.
- [ ] Resolve release-blocking authorization findings.

See [Security Testing](security-testing.md) for the
consolidated security acceptance plan.

## 27. Implementation Status

### 27.1 Backend Implementation

- [x] USER and ADMIN role definitions.
- [x] Default USER role assignment.
- [x] Database-backed role relationships.
- [x] Current user authentication dependency.
- [x] Current database role retrieval.
- [x] Reusable role requirement dependency.
- [x] Administrator authorization dependency.
- [x] Standard user authorization dependency.
- [x] Current user roles endpoint.
- [x] Protected administration user listing.
- [x] Protected administration statistics.
- [x] Role revocation enforcement.
- [x] Restricted administration response schemas.
- [x] Dedicated RBAC regression tests.

### 27.2 Frontend Implementation

- [x] Centralized authentication and role state.
- [x] Backend role-name normalization.
- [x] Authentication readiness coordination.
- [x] Authentication guard.
- [x] Guest guard.
- [x] Role guard.
- [x] Safe internal return URL validation.
- [x] Role-based navigation.
- [x] Protected workspace routes.
- [x] Protected administration routes.
- [x] Administrator statistics page.
- [x] Read-only administrator user listing.
- [x] Pagination and page-local filtering.
- [x] Permission-specific error handling.
- [x] Dynamic HTTP 403 error page.

### 27.3 Completed Automated Verification

- [x] Seven backend RBAC tests passed.
- [x] Seventeen frontend guard tests passed.
- [x] Thirty-one sidebar tests passed.
- [x] Forty-four safe return URL tests passed.
- [x] Backend regression suite of 33 tests passed.
- [x] Frontend regression suite of 522 tests passed.
- [x] Frontend verification merged through PR #15.

### 27.4 Remaining Verification

- [ ] Full-stack browser authorization testing.
- [ ] Real database role-change propagation.
- [ ] Administration feature acceptance testing.
- [ ] Final access-control security review.
- [ ] Production deployment verification.
- [ ] Final release-candidate acceptance.

## 28. Future Scope

The following authorization improvements are
outside the current v1 scope:

- Fine-grained permissions.
- Configurable role hierarchies.
- Administrative role-management endpoints.
- User role assignment interfaces.
- Administrative user editing.
- Account activation management.
- Resource ownership policies.
- Attribute-based access control.
- Permission-change notifications.
- Authorization audit logging.
- Organization-level authorization.

Future features should not delay the v1.0.0 release
unless required to address a release-blocking security
or correctness issue.

## 29. Security Standards and References

The authorization architecture uses the following
security references:

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

Implemented controls and passing automated tests
provide evidence for tested authorization behavior.

They do not establish formal OWASP compliance or
constitute an independent security audit.

## 30. Current Development Checkpoint

Date: December 12, 2026.

Backend and frontend authorization features are
implemented.

Phase A backend corrections and Step 22 frontend
verification are completed.

Current reported verification baseline:

| Area | Passing tests |
|---|---:|
| Backend | 33 |
| Frontend | 522 |
| Total | 555 |

Dedicated authorization-related verification includes:

- Seven backend RBAC tests.
- Seventeen frontend route guard tests.
- Thirty-one sidebar tests.
- Forty-four safe return URL tests.

These counts are included in the overall backend
and frontend totals.

The current development task is documentation
synchronization.

The next development phase is Step 23,
full-stack integration testing.

Final authorization security acceptance, production
deployment verification and v1.0.0 release remain
pending.

## 31. Related Documentation

- [Authentication and Session Lifecycle](authentication.md)
- [Security Testing](security-testing.md)
- [Backend Architecture](../architecture/backend-architecture.md)
- [Frontend Architecture](../architecture/frontend-architecture.md)
- [Database Design](../database/database-design.md)
- [Project Roadmap](../../TODO.md)
- [Project README](../../README.md)
