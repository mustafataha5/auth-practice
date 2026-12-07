# Database design

PostgreSQL 17 stores identity, role assignments and refresh session data. SQLAlchemy models and Alembic migrations are the authoritative physical schema.

## Logical entities

| Entity | Responsibility |
|---|---|
| users | Unique normalized email, password hash, account status and timestamps |
| roles | Role definitions, including user and admin |
| user_roles | Many-to-many user-role associations |
| refresh_tokens | Refresh session information, token verification and revocation |
| refresh_token_history | Previously consumed tokens used in reuse detection |

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : defines
    USERS ||--o{ REFRESH_TOKENS : owns
    REFRESH_TOKENS ||--o{ REFRESH_TOKEN_HISTORY : history
```

This is a conceptual ER diagram, not a migration specification. Exact column names, foreign keys, indexes, constraints and history ownership must be checked against the actual models and migrations. Existing ER artwork should be retained.

## Design requirements

- Normalized email uniqueness; registration assigns the default user role.
- Store password hashes, not plaintext passwords.
- Track session revocation and consumed refresh tokens.
- Make rotation and reuse detection consistent under concurrent requests.
- Do not include real credentials or tokens in examples, logs or diagrams.

## Persistence

PostgreSQL uses the postgres_data Docker volume. Redis stores temporary rate-limit counters and is not the authoritative identity database.
