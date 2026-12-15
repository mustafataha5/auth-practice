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
db_id=$(stack ps -q db)
public() { sudo env CURL_CA_BUNDLE="$lineage/fullchain.pem" bash deploy/update-aws.sh "$@"; }
public "$PUBLIC_IP" rotate-key
sudo test -s /etc/auth-practice/before-update.dump
test "$(stack ps -q db)" = "$db_id"
sudo cp /etc/auth-practice/stack.env /etc/auth-practice/previous.env
# A missing local rollback image must trigger recovery without touching data.
echo 'FRONTEND_IMAGE=auth-practice-missing:ci' | sudo tee -a /etc/auth-practice/previous.env >/dev/null
if public "$PUBLIC_IP" rollback; then exit 1; fi
sudo env CURL_CA_BUNDLE="$lineage/fullchain.pem" bash run-aws.sh "$PUBLIC_IP" --check
test "$(stack ps -q db)" = "$db_id"
if [[ -n ${1:-} ]]; then
  public "$PUBLIC_IP" v1.0.1 "$1"
  sudo grep -qx 'PATCH_VERSION=v1.0.1' /etc/auth-practice/stack.env
  test "$(stack ps -q db)" = "$db_id"
  public "$PUBLIC_IP" rollback
  test "$(stack ps -q db)" = "$db_id"
fi
sudo bash run-aws.sh stop
