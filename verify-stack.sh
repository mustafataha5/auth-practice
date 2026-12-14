set -eu
if [ ! -e .env.stack ]; then
  (umask 077; for k in ADMIN DB JWT; do echo "STACK_$k=$(openssl rand -hex 32)"; done >.env.stack)
fi
if [ ! -d .env.tls ]; then
  mkdir -m 700 .env.tls
  openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj /CN=localhost -addext subjectAltName=DNS:localhost -keyout .env.tls/key.pem -out .env.tls/cert.pem
fi
stack() { docker compose --env-file .env.stack -f compose.stack.yaml "$@"; }
stack config -q
stack up -d "${1:---build}" --wait --wait-timeout 180 || { stack ps -a; exit 1; }
stack ps -a
url=https://localhost:8443
probe() { curl -fsS --cacert .env.tls/cert.pem "$url$1"; }
probe /login | grep -qi '<app-root'
test "$(curl --cacert .env.tls/cert.pem -sS -o /dev/null -w '%{http_code}' "$url/api/v1/auth/me")" = 401

stack exec -T db psql -U postgres -d auth -Atc 'SELECT version_num FROM alembic_version'
stack exec -T db psql -U postgres -d auth -Atc 'SELECT name FROM roles ORDER BY name' | grep -qx USER
echo "HTTPS, Angular, API and USER role checks passed"
