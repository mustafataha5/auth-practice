# Auth Practice v1.0.0

This release packages a reference application for studying authentication and authorization. It includes Angular, FastAPI, PostgreSQL 17, Redis 7 and a local HTTPS deployment with Nginx. The application release and API version are separate. The API remains at 0.1.0 under /api/v1.

## What to try

From a fresh v1.0.0 checkout on Linux amd64 or WSL2, run `bash run-demo.sh` from the repository root with Docker Compose v2, OpenSSL and curl. Visit https://localhost:8443/login and register a test account. Check the dashboard, reload a profile, and sign out in a second tab. New accounts have the USER role. Admin statistics and user listings require ADMIN.

The stack creates local credentials and a 30-day self-signed certificate. Keep .env.stack and .env.tls private. To stop without deleting data run `bash run-demo.sh stop`. Keep the credentials with the database volume. Back up the database before applying migrations to existing data.

## Security and limitations

- The browser keeps the access token in memory. The API rotates the HttpOnly refresh cookie and checks session state on protected requests. Cross-tab coordination requires shared storage and Web Locks.
- The password blocklist is small. Recovery, MFA and role-management screens are outside this release.
- This stack binds to loopback. Docker address translation can group clients under one rate-limit key. Recheck client attribution behind any additional proxy.
- The local certificate does not establish public trust. External deployment requires separate configuration and acceptance. Do not expose this stack unchanged.
- Passing checks cover the tested workflows. They do not establish OWASP compliance or constitute an independent audit.

See README.md for setup, TODO.md for release evidence and docs/security/security-testing.md for test scope.
