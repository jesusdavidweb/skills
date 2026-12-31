#!/usr/bin/env bash
set -euo pipefail

root=$PWD
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export CI=true DISABLE_TELEMETRY=1
step() { printf '\n==> %s\n' "$1"; }

step 'Install locked CLI dependencies'
npm ci --ignore-scripts --include=dev --no-audit --no-fund

step 'Validate skills, resources, evals, privacy, presets and hygiene'
npm run validate

step 'Validate canonical skills with skills-ref'
python3.12 -m venv "$tmp/venv"
"$tmp/venv/bin/python" -m pip install --disable-pip-version-check skills-ref==0.1.1
find skills -name SKILL.md -type f | sort > "$tmp/skills"
test -s "$tmp/skills"
while IFS= read -r skill; do
  "$tmp/venv/bin/agentskills" validate "$(dirname "$skill")"
done < "$tmp/skills"

step 'Generate catalog and preset docs'
npm run catalog
npm run presets:docs
step 'Ensure generated catalog and preset docs are committed'
git diff --exit-code HEAD -- catalog/skills.json catalog/presets.json docs/PRESETS.md

step 'Verify skills CLI discovery'
# Some CI environments force colors even when NO_COLOR is set.
export NO_COLOR=1
unset FORCE_COLOR
listing=$(npm run skills:list | node --input-type=module -e '
  import { stripVTControlCharacters } from "node:util";
  import { readFileSync } from "node:fs";
  process.stdout.write(stripVTControlCharacters(readFileSync(0, "utf8")));
')
printf '%s\n' "$listing"
expected=$(node -p "require('./catalog/skills.json').skills.length")
grep -F "Found $expected skills" <<< "$listing"
if grep -Eq '^[^[:alnum:]]+skill-name([[:space:]]|$)' <<< "$listing"; then
  echo 'Template skill leaked into discovery' >&2
  exit 1
fi

step 'Verify installation for Codex, Claude Code, OpenCode and Antigravity'
mkdir "$tmp/install"
cd "$tmp/install"
"$root/node_modules/.bin/skills" add "$root" --skill repo-audit \
  -a codex -a claude-code -a opencode -a antigravity --copy -y
find . -type f -name SKILL.md -print
# Codex, OpenCode and Antigravity share the universal directory.
for client in .agents .claude; do
  cmp "$root/skills/core/repo-audit/SKILL.md" "$client/skills/repo-audit/SKILL.md"
done
step 'All checks passed'
