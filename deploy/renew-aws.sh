#!/bin/bash
# Certbot deploy hook. No checkout scripts run during automatic renewal.
set -euo pipefail
[[ ${RENEWED_LINEAGE:-} == /etc/letsencrypt/live/auth-practice ]] || exit 0
target=/etc/auth-practice/tls
install -d -m 700 "$target"
install -m 600 "$RENEWED_LINEAGE/privkey.pem" "$target/key.pem.new"
install -m 644 "$RENEWED_LINEAGE/fullchain.pem" "$target/cert.pem.new"
mv "$target/key.pem.new" "$target/key.pem"
mv "$target/cert.pem.new" "$target/cert.pem"
web=$(docker ps -q --filter label=com.docker.compose.project=auth-public --filter label=com.docker.compose.service=web)
if [[ -n $web ]]; then
  docker exec "$web" nginx -t
  docker exec "$web" nginx -s reload
fi
