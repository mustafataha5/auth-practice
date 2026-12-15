#!/bin/bash
# Install a root-owned snapshot. The timer does not run a mutable Git checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ $EUID == 0 ]]
host=${1:?Pass the current public hostname or IP address}
[[ $host =~ ^[a-z0-9][a-z0-9.-]+$ ]] || exit 1
bash run-aws.sh "$host" --check
root=/opt/auth-practice-patches
install -d -m 700 "$root" "$root/deploy"
install -m 600 compose.stack.yaml compose.aws.yaml run-aws.sh init-db.sh "$root/"
install -m 600 deploy/update-aws.sh "$root/deploy/"
unit=/etc/systemd/system/auth-practice-patches
cat > "$unit.service" <<EOF
[Unit]
Description=Apply compatible Auth Practice patches from GitHub releases
After=docker.service network-online.target
Requires=docker.service
Wants=network-online.target

[Service]
Type=oneshot
UMask=0077
ExecStartPre=/usr/bin/systemctl is-active --quiet snap.certbot.renew.timer
ExecStartPre=/usr/bin/openssl x509 -in /etc/auth-practice/tls/cert.pem -noout -checkend 86400
ExecStart=/bin/bash $root/deploy/update-aws.sh $host latest
TimeoutStartSec=20min
EOF
cat > "$unit.timer" <<'EOF'
[Unit]
Description=Check for published Auth Practice v1.0 patches every day

[Timer]
OnCalendar=daily
RandomizedDelaySec=20min
Persistent=true

[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now auth-practice-patches.timer
systemctl is-active auth-practice-patches.timer
