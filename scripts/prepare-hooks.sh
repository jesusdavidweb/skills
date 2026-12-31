#!/usr/bin/env bash
set -euo pipefail

# Do not configure a consumer's repository when installed as a dependency.
[[ -d .git || -f .git ]] || exit 0
current=$(git config --get core.hooksPath || true)
if [[ -n "$current" && "$current" != .githooks ]] ||
   [[ -z "$current" && -x "$(git rev-parse --git-path hooks/pre-push)" ]]; then
  echo 'Existing Git hooks detected. Integrate .githooks/pre-push before pushing.' >&2
  exit 1
fi
test -x .githooks/pre-push
git config --local core.hooksPath .githooks
