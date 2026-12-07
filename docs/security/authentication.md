# Authentication and session lifecycle

## Implemented backend

Registration validates email and password, normalizes email, hashes passwords with Argon2id and assigns the default user role. Login returns a JWT access token and sets a refresh cookie. The intended access token lifetime is 15 minutes; confirm configured values before deployment.

```mermaid
sequenceDiagram
    participant U as Angular
    participant B as FastAPI
    participant D as PostgreSQL
    U->>B: POST /auth/login
    B->>D: Validate account and create session
    B-->>U: Access token + refresh cookie
    U->>B: GET /auth/me with Bearer
    B-->>U: User profile
    U->>B: GET /users/me/roles
    B-->>U: Roles
```

## Token handling

| Token | Location | Purpose |
|---|---|---|
| Access token | Angular memory via Signals | Bearer authentication |
| Refresh token | HttpOnly browser cookie | Renew access token through backend |

Do not persist tokens in localStorage or sessionStorage. Cookie Secure, SameSite, path, expiry and production HTTPS settings must be checked against deployment configuration.

## Rotation and reuse detection

```mermaid
sequenceDiagram
    participant A as Angular
    participant F as FastAPI
    A->>F: Protected GET with old access token
    F-->>A: 401
    A->>F: POST /auth/refresh with cookie and CSRF header
    F-->>A: New access token and rotated cookie
    A->>F: Retry GET once
    F-->>A: Response
```

The reported backend tests establish that consumed-token reuse revokes a session, unknown secrets do not revoke it, and concurrent refresh is tested. Angular uses a shared in-flight refresh request; it must not blindly retry failed refresh requests. No refresh is attempted for 403 or public authentication endpoints.

## CSRF and CORS

Refresh and logout are credentialed requests. The backend expects X-CSRF-Intent and validates request origin; verify the exact header value from implementation/tests before integration. Missing or untrusted refresh origins and cross-site logout are covered by backend tests. Configure explicit trusted frontend origins and credential support for development; validate production configuration.

## Logout and session restoration

Backend logout revokes the refresh session. Frontend logout orchestration and restoring a session on page reload are planned for AuthFacade and startup initialization. A failed logout must not be reported as confirmed server revocation.

## Outstanding security work

- Serialize login/logout with refresh; reject stale responses across account changes.
- Coordinate refresh across tabs and handle account changes across tabs.
- Validate behavior after cookie expiry, rejected refresh, network interruption and logout.
- Verify exact cookie settings, header values, CORS and token lifetime from source.
- Ensure UI never exposes secrets or raw sensitive errors.

References: [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/), [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html).
