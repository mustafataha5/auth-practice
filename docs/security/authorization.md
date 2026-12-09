
# Role-Based Access Control (RBAC)

**Last updated:** December 9, 2026

**Target release:** v1.0.0

**Status:** Backend role-based authorization, Angular role
guards, role-aware navigation and read-only administration
features are implemented.

Final authorization regression testing, browser integration
testing and production security verification remain pending.

## Overview

Auth Practice implements role-based access control using
standard user and administrator roles.

The FastAPI backend is the authoritative security boundary.

The Angular frontend uses authentication state, role information
and route guards to provide appropriate navigation and
presentation.

Frontend authorization controls do not replace backend
authorization enforcement.

## Authorization Principles

- Least-privilege access control.
- Deny access when required authorization is missing.
- Server-side authorization enforcement.
- Database-backed role verification.
- Separation of authentication and authorization.
- Defense in depth.
- Explicit administrative access requirements.
- Restricted exposure of sensitive information.
- No trust in client-supplied authorization state.

## Authentication vs. Authorization

| Concept | Responsibility |
|---|---|
| Authentication | Verify the current user's identity and session |
| Authorization | Determine whether the authenticated user may access a resource |

Successful authentication does not automatically grant
administrative permissions.

Administrative access requires an authenticated session
and the appropriate backend role.

## Supported Roles

Backend role definitions are maintained in:

```text
backend/app/core/roles.py
```

| Backend role | Frontend role | Responsibility |
|---|---|---|
| USER | user | Standard authenticated account |
| ADMIN | admin | Access administrative resources |

Backend role names use uppercase values.

The Angular authentication store normalizes role names
to lowercase for frontend consistency.

A user may have multiple assigned roles.

The current implementation uses explicit role membership
rather than a configurable role hierarchy or fine-grained
permission system.

## Default Role Assignment

Newly registered accounts receive the USER role.

Registration performs user creation and role assignment
within the same database transaction.

The public registration request does not allow users
to select or assign administrative roles.

Default role definitions are initialized through:

```text
backend/app/db/seed_roles.py
```

From the backend directory, after applying the required
database migrations:

```bash
python -m app.db.seed_roles
```

This operation initializes the USER and ADMIN role
definitions.

Creating the ADMIN role definition does not automatically
grant administrator privileges to existing or new users.

Administrative role assignment is performed through
trusted database administration procedures during development.

A public role-management API is not implemented.

## Database Authorization Model

Role information is stored in PostgreSQL.

| Table | Responsibility |
|---|---|
| users | User accounts |
| roles | Role definitions |
| user_roles | User-to-role assignments |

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

The user_roles table uses a composite primary key
consisting of user_id and role_id.

This prevents duplicate role assignments.

Foreign keys enforce the relationship between users
and role definitions.

See [Database Design](../database/database-design.md)
for the complete physical schema.

## Backend Authorization Architecture

Backend authorization is implemented in:

```text
backend/app/api/authorization.py
```

Authentication dependencies are implemented in:

```text
backend/app/api/dependencies.py
```

### Authorization Dependencies

| Dependency | Responsibility |
|---|---|
| get_current_user | Validate authentication and current session |
| get_user_roles | Retrieve assigned roles from PostgreSQL |
| require_roles | Require at least one permitted role |
| require_admin | Require the ADMIN role |
| require_user | Require USER or ADMIN |

### Authentication Dependency

Before role-based authorization is evaluated,
get_current_user verifies:

- Bearer authentication credentials.
- JWT signature and required claims.
- Authentication session ownership.
- Session expiration.
- Session revocation status.
- User account existence.
- User account activation status.

Invalid authentication returns HTTP 401.

### Role Retrieval

The get_user_roles function retrieves role names through
the user_roles and roles tables.

Backend authorization decisions use current role records
from PostgreSQL.

Role information supplied by the frontend is not trusted
as proof of authorization.

### Role Requirement Dependency

The require_roles function creates a reusable FastAPI
authorization dependency.

The dependency:

1. Retrieves the authenticated user.
2. Loads the user's current roles.
3. Compares those roles with the permitted roles.
4. Allows the request when at least one permitted role exists.
5. Rejects the request when no permitted role exists.

The function rejects an empty permitted-role configuration.

The current implementation uses any-role matching rather
than requiring every configured role.

### Predefined Role Requirements

```python
require_admin = require_roles(RoleName.ADMIN)

require_user = require_roles(
    RoleName.USER,
    RoleName.ADMIN,
)
```

These dependencies can be reused when implementing
additional protected API resources.

The current-user endpoints require valid authentication
through get_current_user and do not explicitly require
USER or ADMIN membership.

## Backend Authorization Workflow

```mermaid
flowchart TD
    Request["Protected API Request"] --> Auth{"Valid Authentication?"}

    Auth -->|No| Unauthorized["401 Unauthorized"]
    Auth -->|Yes| Required{"Role Requirement?"}

    Required -->|No| Endpoint["Execute Endpoint"]
    Required -->|Yes| Roles["Retrieve Database Roles"]

    Roles --> Match{"Required Role Present?"}

    Match -->|No| Forbidden["403 Forbidden"]
    Match -->|Yes| Endpoint
```

Authentication is evaluated before role-based
authorization.

A valid access token does not bypass role requirements.

## Endpoint Authorization Matrix

| Endpoint | Anonymous | USER | ADMIN |
|---|---|---|---|
| POST /api/v1/auth/register | Allowed | Allowed | Allowed |
| POST /api/v1/auth/login | Allowed | Allowed | Allowed |
| POST /api/v1/auth/refresh | Session credential | Session credential | Session credential |
| POST /api/v1/auth/logout | CSRF validation | CSRF validation | CSRF validation |
| GET /api/v1/auth/me | Denied | Allowed | Allowed |
| GET /api/v1/users/me/roles | Denied | Allowed | Allowed |
| GET /api/v1/admin/users | Denied | Denied | Allowed |
| GET /api/v1/admin/stats | Denied | Denied | Allowed |

Public authentication endpoints remain subject to
their relevant request validation and rate limits.

Refresh requires valid refresh credentials and
CSRF validation.

Logout requires CSRF validation and revokes the
associated session when a valid current refresh
credential is supplied.

Protected endpoints also require valid, non-revoked
authentication sessions and active user accounts.

## Current User Roles Endpoint

Endpoint:

```http
GET /api/v1/users/me/roles
```

Required access: authenticated user.

Example response:

```json
{
  "user_id": "00000000-0000-4000-8000-000000000001",
  "roles": [
    "ADMIN",
    "USER"
  ]
}
```

The response contains the authenticated user's own
identifier and assigned roles.

The endpoint retrieves roles from PostgreSQL and
returns them in sorted order.

It does not accept an arbitrary target user identifier.

Angular consumes this endpoint during authentication
initialization and session loading.

## Administration API Authorization

Administration routes are implemented in:

```text
backend/app/api/v1/routes/admin.py
```

The administration router applies the administrator
authorization dependency at router level.

```python
router = APIRouter(
    prefix="/admin",
    tags=["Administration"],
    dependencies=[Depends(require_admin)],
)
```

This protects all current endpoints registered under
the administration router.

New endpoints added to this router inherit its
administrator dependency.

Additional resource-specific authorization requirements
must still be applied when necessary.

### Admin User Listing

Endpoint:

```http
GET /api/v1/admin/users
```

Required role: ADMIN.

The endpoint provides read-only access to user accounts.

Exposed fields:

- User ID.
- Email address.
- Account activation status.

Password hashes, refresh token hashes and internal
authentication session records are excluded from the
response schema.

Pagination uses the limit and offset parameters.

The existence of pagination does not change the
authorization requirement.

### Admin Statistics

Endpoint:

```http
GET /api/v1/admin/stats
```

Required role: ADMIN.

The response contains:

- Total registered users.
- Total active users.
- Total distinct users assigned the ADMIN role.

The administrator count includes users assigned
the ADMIN role regardless of account activation status.

### Administration Scope

The current administration API is read-only.

The following operations are not implemented:

- Administrative user creation.
- User editing.
- User deletion.
- Account activation changes.
- Role assignment.
- Role removal.
- Role creation.
- Dynamic permission management.

Read-only administration reduces the number of
privileged operations exposed in v1.

## Frontend Authorization Architecture

Angular authorization functionality is maintained in:

```text
frontend/src/app/core/
```

### Relevant Components

| Component | Responsibility |
|---|---|
| AuthStore | Store authentication state and normalized roles |
| AuthFacade | Expose authentication state and role checks |
| AuthService | Retrieve current user and role information |
| AdminService | Access protected administration endpoints |
| authGuard | Restrict protected routes |
| guestGuard | Restrict guest-only routes |
| roleGuard | Require configured frontend roles |
| Navigation configuration | Define role-aware navigation entries |

## Frontend Authorization State

AuthStore maintains the current user's roles as
part of the authenticated session state.

Computed state includes:

- isAuthenticated.
- isAdmin.
- isInitialized.
- isLoading.

The isAdmin selector requires:

- A valid authenticated frontend state.
- The normalized admin role.

The hasRole method requires authenticated state
and membership in the requested role.

Frontend role state is not authoritative evidence
of backend permissions.

## Role Name Normalization

Backend roles are represented using uppercase values.

Angular navigation and route configuration use
lowercase role names.

AuthStore normalizes roles when establishing a
session or updating assigned roles.

```typescript
roles: roles.map(role => role.toLowerCase())
```

Examples:

```text
USER  → user
ADMIN → admin
```

Normalization provides consistent frontend role
comparison.

It does not modify database records, issue new
permissions or alter backend authorization decisions.

## Angular Route Guards

Guard implementations are located in:

```text
frontend/src/app/core/guards/
```

### Implemented Guards

| Guard | Responsibility |
|---|---|
| authGuard | Require authenticated state |
| guestGuard | Restrict guest pages to anonymous users |
| roleGuard | Require at least one configured role |
| waitForAuthReady | Wait for authentication readiness |

Route guards account for application initialization
and session restoration before evaluating navigation.

### Authentication Guard

The authentication guard protects authenticated
application routes.

Unauthenticated users are redirected to login.

The intended destination may be preserved as a
return URL, subject to internal URL validation.

### Guest Guard

The guest guard protects login and registration
routes from unnecessary authenticated access.

Authenticated users are redirected away from
guest-only authentication pages.

### Role Guard

The role guard reads required roles from Angular
route data.

Example:

```typescript
data: {
  roles: ['admin']
}
```

The guard verifies that:

- Authentication initialization is complete.
- The user is authenticated.
- Required roles are configured.
- Required role configuration is a non-empty array
  of strings.
- The authenticated user has at least one required role.

Unauthenticated users are redirected to login.

Missing, empty or invalid required-role configuration
results in forbidden navigation.

Authenticated users without the required role are
redirected to:

```text
/403
```

## Frontend Route Access Matrix

Application routes are defined in:

```text
frontend/src/app/app.routes.ts
```

| Route | Anonymous | USER | ADMIN |
|---|---|---|---|
| /login | Allowed | Redirected | Redirected |
| /register | Allowed | Redirected | Redirected |
| /dashboard | Denied | Allowed | Allowed |
| /profile | Denied | Allowed | Allowed |
| /admin | Denied | Denied | Allowed |
| /admin/users | Denied | Denied | Allowed |
| Public error pages | Allowed | Allowed | Allowed |

The root route redirects to /dashboard.

The protected application layout applies authGuard
to parent and child navigation.

Administration routes additionally apply roleGuard
with the admin role requirement.

All current administration routes are implemented
and enabled.

## Frontend Authorization Workflow

```mermaid
flowchart TD
    Route["Protected Route"] --> Ready["Wait for Authentication Readiness"]

    Ready --> Auth{"Authenticated?"}

    Auth -->|No| Login["Redirect to Login"]
    Auth -->|Yes| Required{"Role Required?"}

    Required -->|No| Allow["Allow Navigation"]
    Required -->|Yes| Match{"Matching Role?"}

    Match -->|Yes| Allow
    Match -->|No| Forbidden["Redirect to /403"]
```

Successful frontend navigation does not guarantee
that a subsequent backend request will be authorized.

The backend independently evaluates every protected
administration request.

## Role-Based Navigation

Navigation configuration is maintained in:

```text
frontend/src/app/shared/config/navigation.config.ts
```

The configuration defines:

- Navigation groups.
- Labels.
- Route destinations.
- Icon names.
- Required roles.
- Disabled states.

### Current Navigation Configuration

| Group | Navigation item | Route | Required role | Enabled |
|---|---|---|---|---|
| Workspace | Dashboard | /dashboard | None | Yes |
| Workspace | My Profile | /profile | None | Yes |
| Administration | Overview | /admin | admin | Yes |
| Administration | Users | /admin/users | admin | Yes |

Workspace navigation is available to authenticated
users.

Administration navigation requires the admin role.

The sidebar derives visible navigation entries from
the authenticated user's roles.

The dashboard also derives quick navigation links
from the shared navigation configuration.

Hidden navigation items do not constitute an
authorization control.

Users must not gain backend access merely by
discovering or directly entering a hidden route.

## Implemented Administration Features

### Administration Dashboard

Location:

```text
frontend/src/app/features/admin/dashboard/
```

Route:

```text
/admin
```

The component retrieves administrative statistics
through AdminService.

It includes:

- Administrator-state checks.
- Loading state.
- Error state.
- Request timeout.
- Lifecycle-aware subscription cleanup.
- Permission-specific error messages.

Backend authorization is independently enforced
by the administration router.

### Administration User Listing

Location:

```text
frontend/src/app/features/admin/users/
```

Route:

```text
/admin/users
```

The component provides:

- Read-only user information.
- Account activation status.
- Offset-based pagination.
- Page-local email search.
- Page-local account status filtering.
- Loading state.
- Error state.
- Request timeout.
- Administrator-state checks.

Both administration components verify administrator
state before applying successful API responses.

These checks provide an additional presentation-level
safeguard but do not replace backend access control.

### User Dashboard and Profile

The dashboard and profile routes require valid
authentication.

They display information belonging to the current
authenticated user.

The profile page does not currently allow requests
for another user's account through an arbitrary
user identifier.

Profile editing and administrative modification
are outside the current v1 scope.

## Authorization Errors

### HTTP 401 Unauthorized

HTTP 401 indicates missing or invalid authentication.

Examples:

- Missing Bearer credentials.
- Invalid JWT signature.
- Expired access token.
- Invalid session ownership.
- Revoked authentication session.
- Expired authentication session.
- Missing or inactive user account.

The backend authentication dependency includes
a Bearer WWW-Authenticate challenge when returning
an authentication failure.

Eligible protected GET requests may initiate one
coordinated refresh and retry through the Angular
refresh interceptor.

See [Authentication](authentication.md) for the
complete refresh behavior.

### HTTP 403 Forbidden

HTTP 403 indicates that access has been refused.

Examples:

- An authenticated user requests an admin endpoint
  without the ADMIN role.
- A request fails CSRF validation.

HTTP 403 does not initiate automatic access-token
refresh.

Refreshing authentication credentials must not be
used to bypass insufficient authorization.

### Error Presentation

Angular provides a reusable 403 error page at:

```text
/403
```

The role guard redirects denied navigation to
this route.

Administration API failures are also handled
contextually within their feature components.

A backend 403 response does not automatically
require a full-page error redirect.

## Role Changes and Stale Frontend State

The backend retrieves current role information
from PostgreSQL during administration authorization.

If an administrator's role is removed, subsequent
role-protected requests should be rejected even
when their JWT remains valid.

The current Angular implementation loads role
information during:

- Successful login.
- Startup session restoration.

Automatic access-token refresh updates the access
token but does not independently reload all user
roles.

Consequently, frontend role state may become stale
when role assignments change on the server.

A user may temporarily continue to see administration
navigation entries after their backend administrative
permissions have been removed.

The backend must still reject unauthorized requests.

An in-flight request that was authorized before a
role change is not necessarily cancelled by that
subsequent change.

### Future Synchronization Improvements

Possible improvements include:

- Refreshing role state after an authorization failure.
- Explicit role-state synchronization.
- Updating permissions when an application session
  is restored or resumed.
- Clearing administrative feature data when role
  changes are detected.

These improvements are not currently implemented.

Final security verification should determine whether
additional synchronization is required for v1 or
can be deferred.

## Security Boundaries

The browser is not a trusted authorization boundary.

A user can potentially manipulate:

- Browser application state.
- Client-side JavaScript.
- Frontend role values.
- Navigation configuration.
- Route guard behavior.
- Direct HTTP requests.

Such manipulation must never grant access to
protected backend resources.

### Defense-in-Depth Model

```mermaid
flowchart TD
    UI["Role-Aware Navigation"] --> Guard["Angular Route Guards"]

    Guard --> Request["Authenticated API Request"]

    Request --> Auth["Backend Authentication"]

    Auth --> RBAC["Database-Backed Role Check"]

    RBAC --> Resource["Protected Resource"]
```

| Security layer | Responsibility |
|---|---|
| Navigation visibility | User experience |
| Angular guards | Navigation restrictions |
| AuthStore | Local authentication presentation |
| Backend authentication | Verify identity and session |
| Backend role dependencies | Enforce actual permissions |
| Response schemas | Restrict returned data |
| Database constraints | Preserve relational integrity |

Only trusted backend enforcement determines whether
access to protected resources is permitted.

## Access Control Risks and Limitations

The current implementation addresses role-based
authorization within the defined v1 scope.

The following considerations require continued review.

### Broken Access Control

Protected resources must not be accessible through:

- Direct API requests without authentication.
- Valid standard-user access tokens.
- Manipulated frontend roles.
- Direct navigation to administrative URLs.
- Missing role configuration.
- Revoked or expired sessions.

### Privilege Escalation

Public registration must not permit administrative
role assignment.

Client-supplied role information must not override
database-defined role membership.

Administrative role assignment must remain limited
to trusted procedures until dedicated management
features are implemented.

### Object-Level Authorization

The current profile endpoint returns the authenticated
user's own information.

No general user-detail endpoint accepting arbitrary
user identifiers is currently implemented.

Future resource-detail endpoints must enforce
object-level ownership or explicit administrative
authorization.

Role checks alone are not sufficient for every
resource-specific authorization requirement.

### Sensitive Information Exposure

Administration responses must exclude:

- Password hashes.
- Refresh token hashes.
- Raw authentication credentials.
- JWT signing secrets.
- Internal session records not required by the feature.

User email addresses and account status remain
personal account information and should be exposed
only to appropriately authorized callers.

### Current Limitations

- Only USER and ADMIN roles are supported by the
  current application authorization model.
- Fine-grained permissions are not implemented.
- No administrative role-management API exists.
- No automatic role-change notification mechanism exists.
- Frontend role state can become stale.
- No dedicated access-control audit log is implemented.
- Final browser authorization testing is pending.

## Authorization Acceptance Testing

### Backend Authentication and RBAC

- [ ] Anonymous requests to /auth/me return 401.
- [ ] Anonymous requests to /users/me/roles return 401.
- [ ] Anonymous requests to /admin/users return 401.
- [ ] Anonymous requests to /admin/stats return 401.
- [ ] Authenticated USER can retrieve their own profile.
- [ ] Authenticated USER can retrieve their own roles.
- [ ] Authenticated USER cannot access admin users.
- [ ] Authenticated USER cannot access admin statistics.
- [ ] Authenticated ADMIN can access admin users.
- [ ] Authenticated ADMIN can access admin statistics.
- [ ] Both USER and ADMIN roles can coexist on an account.
- [ ] Newly registered accounts receive the USER role.
- [ ] Public registration cannot assign ADMIN privileges.
- [ ] Inactive administrator accounts are rejected.
- [ ] Revoked administrator sessions are rejected.
- [ ] Expired administrator sessions are rejected.

### Role Change Verification

- [ ] Removing ADMIN prevents subsequent admin API access.
- [ ] Previously issued JWTs do not bypass removed roles.
- [ ] Frontend role manipulation does not affect backend permissions.
- [ ] Stale frontend role state cannot authorize protected requests.
- [ ] Role changes during active requests are reviewed.

### Frontend Route Verification

- [ ] Guests cannot access /dashboard.
- [ ] Guests cannot access /profile.
- [ ] Guests cannot access /admin.
- [ ] Guests cannot access /admin/users.
- [ ] Standard users can access their dashboard.
- [ ] Standard users can access their profile.
- [ ] Standard users are redirected from /admin to /403.
- [ ] Standard users are redirected from /admin/users to /403.
- [ ] Administrators can access both administration routes.
- [ ] Guards wait for authentication initialization.
- [ ] Missing role configuration is denied.
- [ ] Empty role configuration is denied.
- [ ] Invalid role configuration is denied.
- [ ] Direct URL navigation respects route permissions.
- [ ] Return URL validation prevents unsafe redirects.

### Navigation and UI Verification

- [ ] Workspace navigation is visible to authenticated users.
- [ ] Administration navigation is hidden from standard users.
- [ ] Administration navigation is visible to administrators.
- [ ] Administrator quick links respect role requirements.
- [ ] Role normalization works consistently.
- [ ] Admin components display permission errors correctly.
- [ ] Protected content is removed after session loss.
- [ ] Cross-tab account changes clear outdated authentication state.

### API Response Verification

- [ ] Administrative responses exclude password hashes.
- [ ] Administrative responses exclude refresh token hashes.
- [ ] Admin user pagination remains protected.
- [ ] HTTP 403 does not initiate token refresh.
- [ ] Eligible HTTP 401 responses follow restricted retry behavior.
- [ ] Failed authorization does not expose protected data.

These acceptance items require verification against
the final merged release baseline.

## Implementation Status

### Backend Implementation

- [x] USER and ADMIN role definitions.
- [x] Default USER role assignment.
- [x] Database-backed role associations.
- [x] Current-user authentication dependency.
- [x] Database-backed session validation.
- [x] Reusable role requirement dependency.
- [x] Administrator authorization dependency.
- [x] Standard-user authorization dependency.
- [x] Current-user roles endpoint.
- [x] Router-level administration authorization.
- [x] Read-only admin users endpoint.
- [x] Admin user pagination.
- [x] Admin statistics endpoint.
- [x] Restricted administrative response schemas.
- [x] Existing backend RBAC test suite.

### Frontend Implementation

- [x] Signal-based authentication state.
- [x] Current-user role retrieval.
- [x] Frontend role-name normalization.
- [x] Authentication guard.
- [x] Guest guard.
- [x] Role guard.
- [x] Authentication readiness coordination.
- [x] Forbidden error page.
- [x] Role-aware navigation.
- [x] Protected user dashboard.
- [x] Protected profile page.
- [x] Admin dashboard route.
- [x] Admin users route.
- [x] Admin statistics component.
- [x] Read-only admin user listing.
- [x] Enabled administrator navigation.
- [x] Permission-specific API error handling.

### Reported Verification

- [x] Backend RBAC baseline: seven reported passing tests.
- [x] Manual administrator account access reported.
- [x] Manual role-based access checks reported.

### Pending Verification

- [ ] Final backend RBAC regression tests.
- [ ] Frontend route guard automated tests.
- [ ] Full-stack authorization acceptance testing.
- [ ] Direct API authorization testing.
- [ ] Direct URL navigation testing.
- [ ] Server-side role removal verification.
- [ ] Stale frontend role-state testing.
- [ ] Sensitive response-data verification.
- [ ] Production access-control review.
- [ ] Resolution of release-blocking authorization findings.

## Future Scope

The following features are outside the current
v1 application scope:

- Dynamic permission management.
- Administrative role creation.
- Role assignment and removal APIs.
- User activation and deactivation APIs.
- Administrative user editing.
- Administrative user deletion.
- Resource-specific permission policies.
- Multi-tenant authorization.
- Fine-grained access-control policies.
- Dedicated administrative audit logging.

Future authorization extensions should preserve
server-side enforcement, least privilege and
appropriate resource-level access controls.

## Security Standards and References

Authorization design and verification use the
following references:

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP REST Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [OWASP API Security Project](https://owasp.org/www-project-api-security/)

These references guide the project's security design
and acceptance testing.

Passing automated tests does not establish formal
OWASP compliance or constitute an independent
security audit.

## Related Documentation

- [Authentication](authentication.md)
- [Security Testing](security-testing.md)
- [Backend Architecture](../architecture/backend-architecture.md)
- [Frontend Architecture](../architecture/frontend-architecture.md)
- [Database Design](../database/database-design.md)
- [Project Roadmap](../../TODO.md)
