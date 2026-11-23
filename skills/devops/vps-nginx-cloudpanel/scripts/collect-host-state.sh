#!/usr/bin/env bash
set -euo pipefail
uname -a || true
uptime || true
ss -lntup 2>/dev/null || true
systemctl --type=service --state=running --no-pager 2>/dev/null | head -n 100 || true
(ufw status 2>/dev/null || nft list ruleset 2>/dev/null | head -n 120 || true)
if command -v nginx >/dev/null; then
  if nginx -t >/dev/null 2>&1; then
    echo 'Nginx configuration validated.'
  else
    echo 'Nginx configuration could not be validated. Review diagnostics privately.' >&2
  fi
fi
docker ps 2>/dev/null || true
df -h || true
free -h 2>/dev/null || true
