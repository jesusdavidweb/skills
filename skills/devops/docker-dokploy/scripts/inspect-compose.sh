#!/usr/bin/env bash
set -euo pipefail
docker version --format '{{.Server.Version}}' 2>/dev/null || true
docker compose version 2>/dev/null || true
if docker compose config --quiet >/dev/null 2>&1; then
  echo 'Compose configuration validated.'
else
  echo 'Compose configuration could not be validated. Review diagnostics privately.' >&2
fi
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}' 2>/dev/null || true
docker network ls 2>/dev/null || true
docker volume ls 2>/dev/null || true
