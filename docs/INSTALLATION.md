# Installation

JeDavid AI Skills follows the portable Agent Skills `SKILL.md` convention. Use the open `skills` CLI for portable installation, or the native OpenCode V2 HTTP catalog for zero-maintenance OpenCode updates.

## Package runners

The repository does not depend on npm specifically. `skills` can be executed with the JavaScript package runner you already use:

```bash
# npm
npx skills add jesusdavidweb/skills

# pnpm
pnpm dlx skills add jesusdavidweb/skills

# Bun
bunx skills add jesusdavidweb/skills

# Yarn
yarn dlx skills add jesusdavidweb/skills
```

The examples below use `npx` for brevity. Replace `npx skills` with `pnpm dlx skills`, `bunx skills`, or `yarn dlx skills` while keeping the remaining arguments unchanged.

## Recommended setup (Global vs. Project)

Every installed skill loads its `name` and `description` into your agent's base context on every session. To keep token budgets lean and avoid routing noise:

- **Global (`-g`)**: install only the `core-global` preset (7 universal skills, ~330 tokens).
- **Project (inside a repo)**: install the 1–2 domain presets that match that repository (`wordpress`, `web-app`, `cloudflare`, `infra`, `security`, `email`, `product-seo`, `ai-agents`, `automation-data`).

Project installs write a `skills-lock.json` file. Commit it to your project repository so teammates can restore the exact skill set with `npx skills install`.

## Install a preset

See [`docs/PRESETS.md`](PRESETS.md) for the full list of presets and copy-paste commands.

```bash
# Global core skills
npx skills add jesusdavidweb/skills -g -y --skill repo-audit bug-investigation code-review testing-strategy github-delivery production-change dependency-architecture-review

# Example: WordPress project (run inside the project root)
npx skills add jesusdavidweb/skills -y --skill wordpress-deep-audit wordpress-incident-debugging wordpress-security-performance woocommerce-engineering bricks-frontend wp-cli-database-ops
```

From a local checkout of this repository, you can also print or run any preset with:

```bash
npm run preset -- --list
npm run preset -- core-global --global --run
npm run preset -- wordpress --run
```

Or without cloning the repository (Node.js >= 22):

```bash
npx --yes github:jesusdavidweb/skills --list
npx --yes github:jesusdavidweb/skills core-global --global --run
npx --yes github:jesusdavidweb/skills wordpress --run
npx --yes github:jesusdavidweb/skills --doctor
```

## Antigravity setup, budgets, and `--doctor`

Antigravity separates its customization context into two **20,000-token** caps:

- **`Rules` (20,000 tokens)**: `AGENTS.md`, `GEMINI.md`, and `.agents/rules/*.md`.
- **`Other Customizations` (20,000 tokens)**: shared across **Skills** (`name` + path + `description`), custom subagents, workflows, and **MCP server tools**. When exceeded, Antigravity evicts the largest entries first.

Recommended Antigravity practices:

1. **Keep global lean**: install only `core-global` globally (`-g -a antigravity`) and install 1–2 domain presets per project (`.agents/skills/`). Avoid `--all -g` when you also run MCP servers.
2. **Avoid physical duplicates across global roots**: when targeting multiple agents globally (e.g., `-a codex -a antigravity`), let `skills` symlink `~/.gemini/config/skills/<skill>` to `~/.agents/skills/<skill>` instead of passing `--copy`.
3. **Audit your setup with `--doctor`** (read-only; inspects workspace and global roots without modifying any files):

```bash
npx --yes github:jesusdavidweb/skills --doctor
# Local checkout:
npm run doctor
```

4. **Optional toggleable plugin bundles**: if you prefer enabling/disabling whole domain presets inside Antigravity (0 tokens when disabled), build the optional local plugin bundles and install the ones you need:

```bash
npm run plugins:antigravity
agy plugin install ./.dist/antigravity-plugins/jedavid-wordpress
```

## OpenCode V2: recommended HTTP catalog

The repository publishes a generated OpenCode V2 HTTP catalog at `https://skills.jesusdavid.net/`. Add it once to your global `~/.config/opencode/opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "https://skills.jesusdavid.net/"
  ]
}
```

OpenCode reads `index.json` from that base URL and downloads each skill on demand. Every published skill has a deterministic content hash in its `version`; when canonical skill content changes, the version changes and compatible OpenCode versions refresh their cached copy automatically.

The HTTP catalog is generated from `skills/` on every relevant push to `main`. Never edit the generated catalog as a second source of truth.

OpenCode V1 does not use the V2 HTTP catalog; install through the portable CLI instead.

## Browse the portable catalog

```bash
npx skills add jesusdavidweb/skills --list
```

## Install interactively

```bash
npx skills add jesusdavidweb/skills
```

## Install one skill

For a workspace with a focused workload, install only the skills it needs at project scope. Use multiple `--skill` flags to add a related set. A global installation remains visible to clients that combine project and global discovery.

```bash
npx skills add jesusdavidweb/skills \
  --skill wordpress-deep-audit
```

## Target a specific agent

```bash
# OpenAI Codex
npx skills add jesusdavidweb/skills \
  --skill repo-audit -a codex

# Claude Code
npx skills add jesusdavidweb/skills \
  --skill repo-audit -a claude-code

# OpenCode
npx skills add jesusdavidweb/skills \
  --skill repo-audit -a opencode

# Antigravity
npx skills add jesusdavidweb/skills \
  --skill repo-audit -a antigravity
```

Use `-g` to install globally and `-y` for non-interactive installs.

```bash
npx skills add jesusdavidweb/skills \
  --skill repo-audit -g -a codex -y
```

## Install everything (not recommended)

> [!WARNING]
> Installing all 49 skills globally (`--all -g`) adds ~2,800–3,000 tokens of frontmatter metadata to every agent session and increases routing overlap across unrelated domains. Prefer `core-global` globally plus project-level presets, or use the OpenCode V2 HTTP catalog which downloads skills on demand.

```bash
npx skills add jesusdavidweb/skills --all -g
```

Equivalent commands:

```bash
pnpm dlx skills add jesusdavidweb/skills --all -g
bunx skills add jesusdavidweb/skills --all -g
yarn dlx skills add jesusdavidweb/skills --all -g
```

For selected agents only:

```bash
npx skills add jesusdavidweb/skills \
  --skill '*' -a codex -a claude-code -a opencode
```

## Updating CLI-installed skills

Skills installed through the `skills` CLI are **not automatically synchronized when the GitHub repository changes**. Run an update explicitly to fetch newer versions of your installed skills:

```bash
# npm
npx skills update

# pnpm
pnpm dlx skills update

# Bun
bunx skills update

# Yarn
yarn dlx skills update
```

If you installed skills globally, use the global update flag where supported by your installed CLI version:

```bash
npx skills update -g
```

You can inspect the currently installed skills with:

```bash
npx skills list
```

OpenCode V2 HTTP-catalog users do not need the manual update command for this repository: compatible OpenCode versions use catalog versions to refresh changed remote skills.

## Symlink fallback

The CLI normally uses a canonical installation and symlinks skills into agent directories. If the target environment does not handle symlinks correctly, force physical copies:

```bash
npx skills add jesusdavidweb/skills \
  --skill repo-audit -a codex --copy
```

## MiniMax Code

MiniMax can consume Agent Skills through the same portable ecosystem. Because MiniMax Code's client-specific installation path is not treated here as a stable public contract, do not invent or hard-code a `.minimax/skills` directory.

```bash
npx skills add jesusdavidweb/skills -g -y --skill repo-audit bug-investigation code-review testing-strategy github-delivery production-change dependency-architecture-review
```

If the current `skills` CLI exposes a MiniMax-specific target, prefer that target.

## Use without installing

```bash
npx skills use jesusdavidweb/skills \
  --skill wordpress-deep-audit
```
