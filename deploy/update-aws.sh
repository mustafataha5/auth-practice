#!/bin/bash
# Compatible v1.0 patch releases only. Never source an env file or download host code.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
[[ $EUID == 0 ]] || { echo 'Run with sudo' >&2; exit 1; }
export PUBLIC_IP=${1:?Pass public IPv4 or hostname}
action=${2:-v1.0.1}
state=/etc/auth-practice
envfile=$state/stack.env
test -s "$envfile"
unset BACKEND_IMAGE FRONTEND_IMAGE STACK_DB STACK_JWT STACK_ADMIN
exec 9>"$state/update.lock"
flock -n 9 || { echo 'Another update is in progress' >&2; exit 1; }
work=$(mktemp -d "$state/update.XXXXXX")
trap 'rm -rf "$work"' EXIT
stack() {
  docker compose -p auth-public --env-file "$1" -f compose.stack.yaml -f compose.aws.yaml "${@:2}"
}
apply() {
  stack "$1" up -d --no-build --no-deps --pull never --wait --wait-timeout 150 api web || return 1
  # Nginx can cache the previous API address for ten seconds.
  bash run-aws.sh "$PUBLIC_IP" --check && return 0
  sleep 12
  bash run-aws.sh "$PUBLIC_IP" --check
}
fetch() {
  curl --proto '=https' --proto-redir '=https' -fsSL --max-time 45 "$1"
}
repo=mustafataha5/auth-practice
if [[ $action == latest ]]; then
  action=$(fetch "https://api.github.com/repos/$repo/releases/latest" |
    python3 -c 'import json,sys; print(json.load(sys.stdin)["tag_name"])')
fi
current=$(sed -n 's/^PATCH_VERSION=//p' "$envfile")
current=${current:-v1.0.0}
next=$work/next
case "$action" in
  rollback)
    if [[ -f /etc/systemd/system/auth-practice-patches.timer ]]; then
      systemctl disable --now auth-practice-patches.timer
    fi
    test -s "$state/previous.env"
    cp "$state/previous.env" "$next"
    ;;
  rotate-key)
    grep -q '^STACK_JWT=' "$envfile"
    grep -v '^STACK_JWT=' "$envfile" > "$next"
    printf 'STACK_JWT=%s\n' "$(openssl rand -hex 32)" >> "$next"
    ;;
  *)
    [[ $action =~ ^v1\.0\.[1-9][0-9]*$ ]] || { echo 'Only v1.0 patch releases are supported' >&2; exit 1; }
    if [[ $current == "$action" ]]; then
      echo "Already on $current"
      exit 0
    fi
    [[ $(printf '%s\n' "$current" "$action" | sort -V | tail -1) == "$action" ]] || exit 1
    if [[ -n ${3:-} ]]; then
      # An operator may supply a pre-reviewed local manifest.
      cp -- "$3" "$work/images"
    else
      fetch "https://github.com/$repo/releases/download/$action/images.txt" > "$work/images"
    fi
    mapfile -t refs < "$work/images"
    [[ ${#refs[@]} == 2 ]]
    grep -Ev '^(BACKEND_IMAGE|FRONTEND_IMAGE|PATCH_VERSION)=' "$envfile" > "$next"
    for component in backend frontend; do
      ref=${refs[0]}
      if [[ $component == frontend ]]; then ref=${refs[1]}; fi
      [[ $ref == "ghcr.io/$repo-$component@sha256:"* && ${ref##*:} =~ ^[a-f0-9]{64}$ ]] || exit 1
      docker pull "$ref"
      version=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.version"}}' "$ref")
      [[ v$version == "$action" ]] || exit 1
      printf '%s_IMAGE=%s\n' "${component^^}" "$ref" >> "$next"
    done
    printf 'PATCH_VERSION=%s\n' "$action" >> "$next"
    ;;
esac
stack "$next" config -q
# Save a private, validated custom-format backup before changing services.
backup="$state/before-update.dump"
stack "$envfile" exec -T db pg_dump -U postgres -d auth -Fc > "$work/db"
stack "$envfile" exec -T db pg_restore --list < "$work/db" > /dev/null
mv "$work/db" "$backup"
if apply "$next"; then
  if [[ $action == rotate-key ]]; then
    # Never restore a retired signing key on image rollback.
    if [[ -s "$state/previous.env" ]]; then
      grep -v '^STACK_JWT=' "$state/previous.env" > "$work/previous"
      grep '^STACK_JWT=' "$next" >> "$work/previous"
      mv "$work/previous" "$state/previous.env"
    fi
  else
    cp "$envfile" "$work/previous"
    mv "$work/previous" "$state/previous.env"
  fi
  mv "$next" "$envfile"
  echo "Completed $action. Database and Redis containers were retained."
else
  echo 'Update failed. Restoring the prior configuration.' >&2
  apply "$envfile" || echo 'Manual recovery required. Inspect container health.' >&2
  exit 1
fi
