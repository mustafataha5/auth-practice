# Role-Based Access Control (RBAC)

**Last updated:** December 9, 2026

## Overview

Auth Practice implements role-based access control using
User and Admin roles.

FastAPI is the authoritative security boundary.

Angular roles and route guards are used for navigation and
presentation, not as a substitute for backend authorization.

## Roles

| Role | Responsibility |
|---|---|
| User | Access authenticated user resources |
| Admin | Access administrative resources |

New accounts receive the default user role.

## Endpoint authorization

| Endpoint | Anonymous | User | Admin |
|---|---|---|---|
| GET /api/v1/auth/me | Denied | Allowed | Allowed |
| GET /api/v1/users/me/roles | Denied | Allowed | Allowed |
| GET /api/v1/admin/users | Denied | Denied | Allowed |
| GET /api/v1/admin/stats | Denied | Denied | Allowed |

The backend must enforce authorization for every protected
endpoint.

## Frontend authorization state

AuthStore maintains user roles and exposes computed
authentication and administrator state.

AuthFacade coordinates authentication workflows and
user-role retrieval.

AdminService provides typed API access to:

- Admin user listing.
- Admin statistics.

Roles are retrieved from the backend through:

GET /api/v1/users/me/roles

## Implemented route guards

| Guard | Responsibility |
|---|---|
| Auth Guard | Restrict routes to authenticated users |
| Guest Guard | Restrict authentication pages to anonymous users |
| Role Guard | Restrict routes based on required roles |

Route guards must account for application initialization
and session restoration before making access decisions.

An unauthorized user should be redirected to login.

An authenticated user without the required role should be
redirected to the forbidden page.

## Authorization errors

- HTTP 401 indicates missing or invalid authentication.
- HTTP 403 indicates denied access to a resource.

A 403 response must not initiate access-token refresh.

Client-side role manipulation must never grant access to
protected backend resources.

Stale frontend role state may require synchronization,
but backend authorization remains authoritative.

## Implementation status

- [x] User and Admin roles.
- [x] Default user role assignment.
- [x] Backend role enforcement.
- [x] Current-user roles endpoint.
- [x] Admin users endpoint.
- [x] Admin statistics endpoint.
- [x] Frontend role state.
- [x] Typed administration API service.
- [x] Backend RBAC tests.
- [x] Authentication guard.
- [x] Guest guard.
- [x] Role guard implementation; admin route wiring pending.
- [x] Forbidden page.
- [ ] Admin dashboard.
- [ ] Browser authorization testing.

## Future scope

Dynamic permissions, role creation, role assignment and
administrative user modification are outside V1.0 scope.

## Frontend Authorization

Angular provides navigation-level authorization
through functional route guards.

| Guard | Responsibility |
|---|---|
| authGuard | Require authentication |
| guestGuard | Restrict guest pages to anonymous users |
| roleGuard | Require one of the configured roles |

AuthStore exposes roles, isAuthenticated and isAdmin.

AuthFacade exposes the authentication state to
components and guards.

Authorization decisions use roles obtained from
the backend.

Unauthorized navigation is redirected to login.
Authenticated users without the required roles
are redirected to the 403 error page.

## Security Boundaries

Frontend route guards are not security boundaries.

The FastAPI backend must enforce authorization
on every protected endpoint.

Client-side role manipulation must not provide
access to protected resources.

A 403 response must not trigger token refresh.

Role changes on the server may make the frontend
role state stale. Backend authorization remains
decisive.

## Role-based navigation

The application sidebar derives visible navigation items
from the authenticated user's roles.

Administration navigation requires the admin role.

Navigation items without role requirements are available
to authenticated users.

Navigation visibility does not grant permissions.

Protected routes must enforce authentication and role
guards, while the backend remains responsible for
authorization on every protected API endpoint.

Admin feature routes and their browser integration tests
remain pending.

## Outstanding Work

- [x] Connect authentication and guest guards to existing routes.
- [ ] Connect role guard to future admin routes.
- [x] Restrict admin navigation visibility; admin entries remain disabled.
- [ ] Implement admin dashboard and users page.
- [ ] Verify direct navigation to protected routes.
- [ ] Verify immediate server-side role revocation.
- [ ] Implement role-state refresh when appropriate.