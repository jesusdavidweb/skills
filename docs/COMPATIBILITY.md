# Agent Compatibility

This repository uses directory-based Agent Skills:

```text
skills/<domain>/<skill-id>/SKILL.md
```

Each canonical `SKILL.md` uses portable YAML frontmatter with a lowercase kebab-case `name` and a specific `description`. Repository-level licensing is MIT; optional per-skill `license`, `compatibility`, and `metadata` fields may be used when a skill genuinely needs them.

## Canonical source

`skills/` is the source of truth. Do not maintain duplicate skill bodies under `.claude`, `.agents`, `.opencode`, or client-specific directories inside this repository. Installation tooling should place or link the canonical skill into the correct client directory.

## Supported targets

| Environment | Status | Preferred installation |
| --- | --- | --- |
| OpenAI Codex | Supported by the open `skills` CLI | `npx skills add ... -a codex` |
| Claude Code | Supported by the open `skills` CLI | `npx skills add ... -a claude-code` |
| OpenCode | Native Agent Skills support and `skills` CLI target | `npx skills add ... -a opencode` |
| Antigravity | Supported by the open `skills` CLI | `npx skills add ... -a antigravity` |
| MiniMax Code | Agent Skills ecosystem supported; exact client path may evolve | generic `npx skills add ... -g` until a stable MiniMax-specific target is published |
| Other compatible agents | Usually portable | use the agent target exposed by `npx skills` |

## OpenCode discovery

OpenCode natively discovers skills from project/global `.opencode/skills`, `.claude/skills`, and `.agents/skills` sources, and can also load explicit local/HTTP skill sources. Directory-based skills are preferred because supporting `scripts/`, `references/`, and `assets/` can remain adjacent to `SKILL.md`.

## Antigravity discovery, budgets, and plugins

### Discovery roots and precedence

Antigravity discovers skills across two scopes (ordered from highest to lowest priority):

1. **Workspace (CWD up to repository `.git` root)**: `.agents/skills/` (canonical; legacy `.agent/`, `_agents/`, `_agent/` also recognized), `.agents/plugins/<plugin>/skills/`, and `.agents/skills.json` manifests.
2. **Global**: `~/.gemini/config/skills/` (shared by Antigravity App and CLI), `~/.gemini/config/plugins/<plugin>/skills/`, `~/.gemini/config/skills.json`, and `~/.agents/skills/` (cross-agent universal root). Antigravity CLI also reads `~/.gemini/antigravity-cli/skills/` and `~/.gemini/skills/` at highest CLI priority (ignored by Antigravity App), while Antigravity IDE still recognizes legacy `~/.gemini/antigravity/skills/`.

### Token budgets (`Rules` vs. `Other Customizations`)

Antigravity enforces two separate **20,000-token** aggregate context budgets:

- **`Rules` (20,000 tokens)**: dedicated to always-on and global `AGENTS.md` / `GEMINI.md` / `.agents/rules/*.md` files (each rule file is capped at 24 KB).
- **`Other Customizations` (20,000 tokens)**: shared across **Skills** (`name`, path, and `description`), custom subagents, workflows, and **MCP server tools**. When this shared 20,000-token cap is exceeded, Antigravity evicts the largest items first—reducing evicted skills to name-only entries without descriptions. Preloaded `SKILL.md` bodies are also capped at **24 KB** (`24,000` bytes).

Because Skills and MCP tools compete for the same 20,000-token pool, keep only `core-global` installed globally and scope domain presets to project `.agents/skills/`.

### Read-only `--doctor` diagnostic

Run the read-only Antigravity doctor from any project directory to audit local discovery roots, physical duplicates across roots, total metadata token footprint vs. the 20,000-token cap, trigger collisions, and noisy/template skills:

```bash
npx --yes github:jesusdavidweb/skills --doctor
# Or from a local checkout:
npm run doctor
```

### Optional Antigravity plugin bundles (trade-offs)

You can optionally generate per-preset Antigravity plugin bundles (`jedavid-<preset>`) in gitignored `.dist/antigravity-plugins/`:

```bash
npm run plugins:antigravity
```

- **Pros**: Each domain preset becomes a single toggleable unit in Antigravity (`agy plugin install ./.dist/antigravity-plugins/jedavid-<preset>` or `/plugin`). Domain presets ship with `"disabled": true` so they consume **0 tokens** until enabled, and plugin skills are namespaced as `<plugin>:<skill>` to avoid collisions.
- **Trade-offs vs. `skills` CLI**: `agy plugin install <github-url>` expects a single `plugin.json` at the repository root, whereas this repository distributes 10 presets across multiple agents. Therefore `skills` CLI + `skills-lock.json` remains the zero-clone, cross-agent default, while `.dist/antigravity-plugins/` is an optional local build generated from `skills/` without duplicating canonical files in git.

## Portability rules

- `name` must be 1-64 characters, lowercase kebab-case, and match the skill directory.
- `description` must be present and contain at most 1024 characters.
- Keep frontmatter small and cross-agent by default.
- Use relative paths inside a skill.
- Supporting resources belong inside the skill directory.
- Do not assume proprietary tool names when a generic capability description is enough.
- Mark optional tool integrations explicitly.
- Never embed credentials or account identifiers.
- Client adapters must not change canonical semantics.

## Automated validation

CI validates metadata and then asks the open `skills` CLI to discover the repository. It also performs a smoke installation of `repo-audit` for Codex, Claude Code, OpenCode, and Antigravity using `--copy`, avoiding symlink-specific false negatives.

Local checks:

```bash
npm run validate
npm run catalog
npm run presets:docs
npx skills add . --list
```

See `docs/INSTALLATION.md` for install commands.
