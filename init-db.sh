#!/bin/sh
psql -v ON_ERROR_STOP=1 -U postgres -d auth -v password="$APP_PASSWORD" <<'SQL'
CREATE ROLE auth_app LOGIN PASSWORD :'password';
GRANT CONNECT ON DATABASE auth TO auth_app;
GRANT USAGE, CREATE ON SCHEMA public TO auth_app;
SQL
