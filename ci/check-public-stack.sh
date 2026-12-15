#!/bin/bash
# Isolated runner only. No CA requests or AWS credentials.
set -euo pipefail
[[ ${GITHUB_ACTIONS:-} == true && ${RUNNER_ENVIRONMENT:-} == github-hosted ]]
export PUBLIC_IP=192.0.2.41
lineage=/etc/letsencrypt/live/auth-practice
sudo mkdir -p "$lineage"
sudo openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=ci \
  -addext "subjectAltName=IP:$PUBLIC_IP" -keyout "$lineage/privkey.pem" -out "$lineage/fullchain.pem"
renew() { sudo env RENEWED_LINEAGE="$lineage" bash deploy/renew-aws.sh; }
renew
sudo install -m 600 .env.stack /etc/auth-practice/stack.env
stack() { docker compose -p auth-public --env-file .env.stack -f compose.stack.yaml -f compose.aws.yaml "$@"; }
stack config -q
stack up --no-build -d --wait --wait-timeout 180
test "$(stack port web 8443)" = "0.0.0.0:443"
for name in db api redis; do
  test -z "$(docker port "$(stack ps -q "$name")")"
done
renew
sudo env CURL_CA_BUNDLE="$lineage/fullchain.pem" bash run-aws.sh "$PUBLIC_IP" --check
sudo bash run-aws.sh stop
