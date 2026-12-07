# Role-based access control (RBAC)

The backend is the authority for authorization. Angular roles and guards are for navigation and presentation only.

| Endpoint | Anonymous | User | Admin |
|---|---|---|---|
| GET /api/v1/auth/me | Denied | Allowed | Allowed |
| GET /api/v1/users/me/roles | Denied | Allowed | Allowed |
| GET /api/v1/admin/users | Denied | Denied | Allowed |
| GET /api/v1/admin/stats | Denied | Denied | Allowed |

New accounts receive the user role. Role assignments are obtained from GET /api/v1/users/me/roles. The backend tests cover forged admin roles and immediate role revocation.

## Frontend

AuthStore holds roles and exposes computed isAdmin and authentication state. AdminService provides typed calls to users and statistics endpoints. Admin guards, forbidden page and admin UI are pending.

Do not interpret client-side role manipulation as permission. The backend must enforce access on every protected endpoint. A 403 response should not trigger token refresh. A stale client role display may need reloading after a denial; server authorization remains decisive.
