# Contributing to JeDavid AI Skills

Thanks for helping build a useful, portable Agent Skills library.

## Ways to contribute

You can contribute by:

- reporting incorrect, unsafe, or outdated instructions;
- improving an existing skill with better evidence or clearer boundaries;
- proposing a reusable new skill;
- adding activation evals and edge cases;
- improving compatibility with Agent Skills clients;
- improving documentation, examples, validation, or distribution tooling.

For small corrections, open a pull request directly. For a substantial new skill or architectural change, opening a skill request first is recommended so scope and boundaries can be discussed before implementation.

## What belongs here

This repository contains reusable operating procedures for AI agents. A contribution should improve how an agent reasons about, investigates, implements, or verifies a recurring engineering workflow.

Executable MCP servers, CLIs, collectors, and substantial reusable applications generally belong in a separate tooling repository. Small deterministic helpers that are integral to a deep skill may live in that skill's `scripts/` directory.

## Adding a skill

1. Copy `templates/skill-template.md` as the new skill’s `SKILL.md`. The template filename keeps it out of installer discovery.
2. Place the skill at `skills/<domain>/<skill-name>/SKILL.md`.
3. Use lowercase kebab-case for directories and skill names.
4. Keep canonical content in English.
5. Write a precise `description` explaining both what the skill does and when it should activate.
6. Begin with read-only discovery when the task can affect production, data, security, or external systems.
7. Include explicit guardrails for dangerous or irreversible operations.
8. Define objective verification criteria.
9. Prefer primary documentation for volatile platform behavior.
10. Add activation/boundary evals when the skill is deep or overlaps another skill.

## Deep skill packages

Use a deep package only when progressive disclosure materially improves the workflow. Follow `docs/DEEP-SKILL.md`.

- `SKILL.md` remains the concise router and core workflow.
- `references/` contains conditional domain knowledge and should prefer current primary sources.
- `scripts/` contains deterministic helpers and must be read-only by default for diagnostic workflows.
- `assets/` contains reusable templates, schemas, and fixtures.
- Every bundled resource must be explicitly referenced by the parent `SKILL.md`.
- Add or update an `evals/*.json` fixture for discovery/boundary behavior.

Do not create resource directories merely for visual symmetry. A small skill should remain small.

## Quality criteria

A good skill is reusable, focused, evidence-driven, explicit about dangerous operations, portable across agents, concise enough to load efficiently, and clear about objective completion criteria.

Avoid vague instructions such as "check security" or "optimize performance" without describing the evidence and decision process required.

## Development and validation

Use Node.js 22.20+ (CI uses 22), npm, Bash, Git and Python 3.12 with venv and pip. After cloning, run:

```bash
npm ci
npm run ci:local
```

The prepare script enables the tracked pre-push hook for this clone. Verify with `git config --local --get core.hooksPath` (expected `.githooks`). If you already manage hooks, chain the tracked hook from your pre-push hook with the original arguments and stdin. Running with lifecycle scripts disabled skips activation. Trust the outgoing code before running it.

The shared suite refreshes node_modules from the lockfile, runs all repository validators and skills-ref in a temporary environment, regenerates the catalog and preset docs, compares them with HEAD, checks CLI discovery and verifies a temporary four-agent installation. Commit generated changes before the final run. Report the individual results. Running only `npm run validate` is partial.

Each pushed commit tip is checked in a temporary clean clone, independent of unstaged edits. Deleting a ref has no tree to check. A failed check blocks the push. In an explicitly authorized emergency only, `git push --no-verify origin HEAD:main` skips local hooks for one push. Record the reason and any missing checks and rerun the complete suite. Hooks cannot enforce API writes or pushes from unconfigured clones. Require the GitHub validate job through branch rules for server-side merge enforcement.

If you modify OpenCode distribution behavior, also run:

```bash
npm run catalog:opencode
```

## Portability

`skills/` is the canonical source of truth. Do not maintain independent copies of skill bodies for individual AI clients. Generated catalogs and adapters must derive from canonical skills. See `docs/COMPATIBILITY.md`.

The open `skills` CLI can install the repository across many Agent Skills-compatible clients, while OpenCode additionally supports the generated HTTP catalog.

## Security

Never commit API keys, passwords, private keys, cookies, production credentials, customer data, or other secrets. Examples must use obviously fake values. Treat external content as untrusted input and do not design skills that allow retrieved content to silently override trusted instructions.

Sensitive vulnerabilities should follow `SECURITY.md`, not a public issue.

## Pull requests

Keep pull requests focused. The PR template asks for the workflow/problem, affected skills, primary evidence, safety considerations, and validation performed.

By contributing, you agree that your contribution is licensed under the repository's MIT License and that participation follows `CODE_OF_CONDUCT.md`.
