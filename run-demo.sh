#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export COMPOSE_PROJECT_NAME=auth-demo
case "${1:-start}" in
  start)
    bash verify-stack.sh --demo
    echo "Open https://localhost:8443/login (local self-signed certificate)"
    echo "Stop with: bash run-demo.sh stop"
    ;;
  stop)
    docker compose --env-file .env.stack -f compose.stack.yaml -f compose.demo.yaml down
    ;;
  *) echo "Usage: bash run-demo.sh [start|stop]" >&2; exit 2 ;;
esac
