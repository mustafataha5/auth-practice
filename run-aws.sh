#!/bin/bash
# Run from a reviewed checkout on Ubuntu. Never enable shell tracing around secrets.
set -euo pipefail
cd "$(dirname "$0")"
[[ $EUID == 0 ]] || { echo 'Run with sudo bash run-aws.sh PUBLIC_IPV4' >&2; exit 1; }
state=/etc/auth-practice
envfile=$state/stack.env
stack() {
  docker compose -p auth-public --env-file "$envfile" -f compose.stack.yaml -f compose.aws.yaml "$@"
}
unset STACK_DB STACK_JWT STACK_ADMIN BACKEND_IMAGE FRONTEND_IMAGE
if [[ ${1:-} == stop ]]; then
  PUBLIC_IP=127.0.0.1 stack down
  exit
fi
export PUBLIC_IP=${1:?Pass the current public IPv4 address}
if [[ $PUBLIC_IP =~ ^[0-9.]+$ ]]; then
  python3 -c 'import ipaddress, os; ipaddress.IPv4Address(os.environ["PUBLIC_IP"])'
  acme=(--preferred-profile shortlived --ip-address "$PUBLIC_IP")
  check=-checkip
elif [[ $PUBLIC_IP =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$ ]]; then
  acme=(-d "$PUBLIC_IP")
  check=-checkhost
else
  echo 'Expected an IPv4 address or lowercase DNS name' >&2
  exit 1
fi
origin=https://$PUBLIC_IP
lineage=/etc/letsencrypt/live/auth-practice
install -d -m 700 "$state"
if [[ ! -e $envfile ]]; then
  if docker volume inspect auth-public_pg >/dev/null 2>&1; then
    echo 'Existing public data detected. Restore the matching stack.env first.' >&2
    exit 1
  fi
  umask 077
  for var in ADMIN DB JWT; do
    value=$(openssl rand -hex 32)
    printf 'STACK_%s=%s\n' "$var" "$value"
  done > "$envfile.tmp"
  mv "$envfile.tmp" "$envfile"
fi
stack config -q
if [[ ${2:-} != --check && -n ${2:-} ]]; then exit 2; fi
if [[ ${2:-} != --check ]]; then
  certbot=/snap/bin/certbot
  [[ -x $certbot ]] || { echo 'Install the Certbot snap first.' >&2; exit 1; }
  "$certbot" certonly --standalone \
    --cert-name auth-practice "${acme[@]}" --keep-until-expiring
  openssl x509 -in "$lineage/fullchain.pem" -noout "$check" "$PUBLIC_IP" | grep -q 'does match'
  systemctl is-active --quiet snap.certbot.renew.timer || {
    echo 'Check snap.certbot.renew.timer before public deployment.' >&2
    exit 1
  }
  install -d /etc/letsencrypt/renewal-hooks/deploy
  hook=/etc/letsencrypt/renewal-hooks/deploy/auth-practice
  install -m 700 deploy/renew-aws.sh "$hook"
  RENEWED_LINEAGE=$lineage "$hook"
  stack pull api web db redis
  if docker network inspect auth-demo_edge >/dev/null 2>&1; then
    echo 'Stopping the local demo to free the shared subnet. Its database volume is retained.'
    bash run-demo.sh stop
  fi
  stack up -d --no-build --wait --wait-timeout 180
fi
# Connect locally while checking the certificate against the external IP.
request() {
  curl --noproxy '*' --connect-to "$PUBLIC_IP:443:127.0.0.1:443" --max-time 10 -sS "$@"
}
request -f "$origin/login" | grep -qi '<app-root'
test "$(request -o /dev/null -w '%{http_code}' "$origin/api/v1/auth/me")" = 401
for site in "$origin" https://untrusted.invalid; do
  expected=403
  if [[ $site == "$origin" ]]; then expected=422; fi
  status=$(request -o /dev/null -w '%{http_code}' -H "Origin: $site" \
    -H 'X-CSRF-Intent: 1' -H 'Content-Type: application/json' -d '{}' "$origin/api/v1/auth/login")
  test "$status" = "$expected"
done
echo "Local TLS, UI, authentication and origin checks passed for $origin/login"
echo "Test the URL from a separate device after allowing public TCP 443."
