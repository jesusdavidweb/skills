#!/usr/bin/env bash
set -euo pipefail
DOMAIN="${1:?usage: smtp-connectivity-check.sh domain}"
TIMEOUT="${SMTP_TIMEOUT:-8}"
command -v dig >/dev/null || { echo 'dig required' >&2; exit 2; }
mx_records="$(dig +short MX "$DOMAIN")"
if [[ -z "$mx_records" ]]; then
  echo "No explicit MX answer for $DOMAIN. Check DNS status and implicit MX fallback separately."
  exit 1
fi
if [[ "$mx_records" == '0 .' ]]; then
  echo "$DOMAIN publishes a null MX and does not accept email."
  exit 0
fi
while read -r preference host; do
  host="${host%.}"
  [[ "$preference" =~ ^[0-9]+$ && -n "$host" ]] || continue
  echo "== $host =="
  dig +short A "$host" | sed 's/^/A /'
  dig +short AAAA "$host" | sed 's/^/AAAA /'
  if command -v nc >/dev/null; then
    nc -vz -w "$TIMEOUT" "$host" 25 </dev/null || true
  else
    echo "nc unavailable; DNS only"
  fi
done < <(printf '%s\n' "$mx_records" | sort -n)
