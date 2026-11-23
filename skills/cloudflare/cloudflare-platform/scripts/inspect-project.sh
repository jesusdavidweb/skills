#!/usr/bin/env bash
set -euo pipefail
echo '== Project files =='
for f in wrangler.json wrangler.jsonc wrangler.toml package.json; do [[ -f "$f" ]] && echo "$f"; done
echo '== Wrangler =='
if [[ -x node_modules/.bin/wrangler ]]; then
  ./node_modules/.bin/wrangler --version
elif command -v wrangler >/dev/null; then
  wrangler --version
else
  echo 'Wrangler is not installed locally or on PATH.'
fi
echo '== Binding/config hints =='
grep -RniE 'd1_databases|kv_namespaces|r2_buckets|durable_objects|queues|hyperdrive|workflows|compatibility_date' --include='wrangler.*' . 2>/dev/null || true
