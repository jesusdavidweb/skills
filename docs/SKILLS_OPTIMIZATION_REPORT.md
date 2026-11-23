# Skills optimization report

## Summary

The portable installer now discovers 49 canonical skills. The authoring template remains available under a filename that the installer does not treat as a skill entry. The five mail skills retain separate triggers and use 1,510 fewer entry-file tokens (45.0%). Both Dokploy names remain available because the consolidation prototype broke installation by the existing `dokploy-production` name. The canonical layout, validators and OpenCode HTTP catalog format are unchanged.

## Implementation

| Skill | Entry tokens | Description tokens | Preserved workflow and conditional detail |
| --- | ---: | ---: | --- |
| `email-deliverability` | 555 → 387 | 80 → 49 | Trace the real egress and verify sender identity, SPF/DKIM/DMARC, PTR, HELO, TLS and placement. Select the existing authentication, reputation or affected-provider reference when needed. |
| `mail-delivery-observability` | 623 → 356 | 50 → 39 | Measure unique queue IDs, final/current outcomes, age, attempts and direct/relay cohorts. Extended alert and denominator details live in `references/metrics.md`. |
| `postfix-billionmail` | 536 → 355 | 55 → 50 | Find the active listener, effective configuration and container mounts. Preserve queue safeguards, TLS/SASL, signing and reload/recreation checks. |
| `postfix-selective-relay` | 704 → 347 | 53 → 38 | Preserve direct delivery by default and verify both routes by queue ID. Transport-map, retry/fallback and authentication detail lives in `references/transport-maps.md`. |
| `smtp-production-debugging` | 936 → 399 | 74 → 47 | Classify failures at the earliest evidenced layer, use same-source MX controls and verify recovery by unique queue outcome. Response and probe interpretation lives in `references/diagnostic-layers.md`. |

The three expanded references add 361 tokens. Scripts and assets are unchanged. Some descriptions exceed 45 tokens to retain activation cues. Entries that need a reference incur the cost of reading it separately.

The Skills CLI scanned the repository for files named `SKILL.md` and included `templates/SKILL.md` because it contained valid frontmatter. Renaming it to `templates/skill-template.md` preserved its bytes. Contributors copy it to a canonical skill directory as `SKILL.md`. Skills CLI 1.8.1 and 1.9.0 both reproduced the original 50 entries. The new list matched all 49 canonical names. CI checks the listed count against the canonical catalog and rejects the template name.

## Dokploy decision

A disposable 48-skill prototype kept the standalone Compose path in `docker-dokploy` and conditionally loaded the existing `references/dokploy.md` for Dokploy. It retained repository/branch, Auto Deploy and Compose path settings, environment handling, secret File Mounts, persistent data, profiles, production routing, build/test gates, live health, migrations and rollback. It passed repository schema checks and both catalog builds. Its single combined entry measured 314 tokens against 1,138 for the existing pair. Reading the conditional reference in the prototype adds 828 tokens beyond the existing Dokploy reference.

The prototype selected the surviving entry for ordinary Compose and for production Dokploy in the Codex smoke tests, and it read the conditional reference for the production task. Skills CLI 1.9.0 returned `SKILLS_NO_MATCHING_SKILLS` for `--skill dokploy-production` against that prototype. Existing exact-name install commands and explicit references would require migration. No portable alias was verified across the four clients. The prototype was therefore kept outside the checkout. Both canonical entries remain, and the fixtures cover standalone Compose and Dokploy production rollback separately.

## Measurements

The baseline was reproduced from `580726458244f79f9f1d1e14b08ebbbc294517a4`. The raw UTF-8 procedure uses `tiktoken 0.14.0`, `o200k_base` and `encode_ordinary` as documented in the audit. Measure discovery metadata by YAML-parsing each canonical file and encoding `name + "\n" + description`. Encode each full file, each description and each reference separately before summing. The vocabulary SHA-256 was `446a9538cb6c348e3516120d7c08b09f57c36495e2acfffe59a5bf8b0cfb1a2d`. Count evals by summing each fixture's `cases` array. Reproduce installer discovery with `npx --yes skills@1.9.0 add <snapshot> --list` on the baseline archive and current checkout.

| Metric | Before | After | Difference |
| --- | ---: | ---: | ---: |
| Canonical skill count | 49 | 49 | 0 |
| Installable discovered entries | 50 | 49 | −1 (−2.0%) |
| Discovery metadata tokens | 2,133 | 2,044 | −89 (−4.2%) |
| Full `SKILL.md` tokens | 13,117 | 11,607 | −1,510 (−11.5%) |
| Five email `SKILL.md` tokens | 3,354 | 1,844 | −1,510 (−45.0%) |
| Email description tokens | 312 | 223 | −89 (−28.5%) |
| Dokploy entry-file tokens | 1,138 | 1,138 | 0 |
| Reference tokens | 7,306 | 7,667 | +361 (+4.9%) |
| Evaluation cases | 72 | 91 | +19 (+26.4%) |

Codex CLI 0.171.0 rendered all 49 repository rows in both arms. Flatten each snapshot's skill directories into equal-depth temporary `.agents/skills/` directories and run `codex debug prompt-input 'Reply READY.'` with temporary `HOME` and `CODEX_HOME`. Extract the decoded skills block and encode the canonical rows joined by newlines. The rendered rows measured **2,893 → 2,804 estimated tokens** (−89, −3.1%), including paths. The count describes local prompt rendering.

## Evaluations and actual token usage

Schema validation passed for 26 fixture files and 91 cases (36 positive, 55 negative), with all 24 deep skills covered. Cases include SMTP triage versus recurring reporting, sender authentication versus relay exceptions, mapped and unmapped controls, ordinary Compose, Dokploy rollback and a task that needs no specialized skill. The fixture validator checks structure and names.

A separate authenticated smoke test used Codex 0.171.0 and fixed `gpt-6.2-sol`. Run each row with `codex -c features.apps=false -a never exec --model gpt-6.2-sol --skip-git-repo-check --sandbox read-only --ephemeral --json`. Use the matching fixture prompts and append `Work only from this disposable workspace. For an operational task, give a brief verification plan without contacting any service or making changes.` Use fresh sessions, isolated authentication and the same nine relevant skills in each arm (the Dokploy prototype has eight). Include the five email skills, both Dokploy entries, `production-change` and `vps-nginx-cloudpanel`. Review successful skill and reference reads in command events and score the verification steps in the final plan. The arithmetic control had no skill reads in any arm.

| Matched prompt | Compared against baseline | Successful primary reads | Model-reported input tokens | Cached input tokens |
| --- | --- | --- | ---: | ---: |
| Active SMTP timeout | Checkout | SMTP debugging in both. Checkout also read Postfix mechanics. | 75,085 → 50,688 | 52,352 → 45,184 |
| Weekly mail report | Checkout | Mail delivery observability in both | 75,655 → 74,021 | 62,848 → 61,824 |
| DKIM and DMARC failure | Checkout | Email deliverability in both | 74,692 → 50,568 | 51,328 → 46,464 |
| Destination relay exception | Checkout | Selective relay in both | 50,520 → 50,159 | 41,088 → 41,088 |
| Ordinary Compose | Prototype | Docker/Dokploy in both | 49,745 → 49,160 | 36,736 → 43,136 |
| Dokploy production rollback | Prototype | Baseline read both Dokploy entries and production safeguards. Prototype read the combined entry and its deployment reference. | 77,127 → 51,502 | 63,616 → 43,136 |
| Arithmetic control | Checkout, prototype | No specialized skill in all three | 16,053 → 15,964 / 15,928 | 13,696 in all three |

There was one run per prompt and arm, with 15 completed turns. The plans retained the observed queue, route and production safeguards. Live behavior was outside the synthetic test. Usage comes from `turn.completed` and includes cumulative request input through different tool trajectories. The paired differences do not isolate a causal token saving or measure peak input. The sample cannot establish an activation rate.

## Validation and compatibility

| Check | Result |
| --- | --- |
| `npm run validate` | Passed on Node 26.13.1. 49 skills, 95 referenced resources, 91 fixture cases, zero privacy errors or warnings. |
| `npm run catalog` | Passed. Regenerated inventory matches the checked-in file byte for byte because it records names and paths. |
| `npm run catalog:opencode` | Passed. The generated index has all 49 names, existing version/file conventions and payloads byte-identical to the canonical sources. The generated output is disposable. |
| `npm run skills:list` | Passed with Skills CLI 1.9.0 after fetching it into a temporary npm cache. Verified every canonical name and template exclusion. |
| Codex | Temporary copy installation and native prompt discovery passed. Authenticated skill and relative reference reads were observed. |
| Claude Code | Temporary copy installation passed under `.claude/skills`. Native model selection and resource retrieval are unverified. |
| OpenCode | Temporary copy installation passed under `.agents/skills`. The local API probe did not return a skill inventory, leaving native selection and HTTP refresh unverified. |
| Antigravity | Temporary copy installation passed under `.agents/skills`. Native selection and resource retrieval are unverified. |

The four installer tests used Skills CLI 1.8.1 and checked all bytes for `smtp-production-debugging`, `docker-dokploy` and `dokploy-production`, including their packaged resources. The independent CI `skills-ref` check was skipped because the executable was absent locally. The existing GitHub workflows were not run remotely. No global installations were changed.

## Changed files and follow-up

- Modified the five mail entry files and the three references named above.
- Modified five existing fixtures (`docker-dokploy`, `email-deliverability`, `mail-delivery-observability`, `postfix-selective-relay` and `smtp-production-debugging`) and `evals/BOUNDARIES.md`. Added `evals/dokploy-production.json` and `evals/postfix-billionmail.json`.
- Modified `.github/workflows/validate-skills.yml`, `README.md`, `CONTRIBUTING.md`, `docs/INSTALLATION.md` and `docs/COMPATIBILITY.md`. Added this report.
- Renamed the authoring template. No canonical skill was removed. The pre-existing audit and unrelated workspace files were preserved.

Before revisiting Dokploy consolidation, agree on a migration for exact-name consumers, then replay explicit and implicit invocation and relative-resource checks on all four clients. Repeat paired trials before treating the observed token deltas as expected runtime savings.
