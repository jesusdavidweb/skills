# Skill behavior evaluation follow-up

The first optimization remains the baseline. See [the inventory audit](SKILLS_AUDIT.md) and [the first optimization report](SKILLS_OPTIMIZATION_REPORT.md). All 49 skill packages remain in place, including both Dokploy names. The current pass adds routing and behavior fixtures for four previously uncovered skills.

## Decisions pending behavioral evidence

| Skill | Decision | Distinct purpose and candidate boundary |
| --- | --- | --- |
| `bug-investigation` | NEEDS EVIDENCE | Diagnose an observed failure. A compact candidate emphasizes reproduction, one-variable hypothesis tests, and checking adjacent behavior. The current description can overlap with subsystem incident skills. |
| `code-review` | NEEDS EVIDENCE | Review implementation contracts and report actionable defects with locations. A compact candidate emphasizes tracing changed behavior and supported inputs. Compare against Codex's existing review behavior. |
| `repo-audit` | NEEDS EVIDENCE | Map evidence across code, deployment, and quality gates before planning changes. A compact candidate keeps discovery read-only and distinguishes observed risks from unknowns. Check whether it still covers generated files, deployment, and architecture evidence. |
| `typescript-web-stack` | NEEDS EVIDENCE | Preserve framework-specific Astro hydration, SvelteKit server/client boundaries, and Next.js caching and rendering checks. A narrower candidate ties activation to framework or runtime constraints. Check whether it still supports everyday implementation work. |

The historical inventory documents a purpose for the other 45 skills. This pass screened their discovery descriptions and package inventory. It did not independently reassess every entry body, resource, or fixture expectation. Their incremental behavioral value remains unmeasured in this pass. There are no supported simplifications, merges, or removals yet.

## Evaluation evidence

The fixtures increase coverage from 26 to 30 skills and from 91 to 103 cases. Each added file specifies an in-scope task, a neighboring intent, and a no-skill arithmetic control. The four arithmetic rows express one control against four different activation targets. Existing fixtures were preserved.

The isolated Codex CLI 0.171.0 smoke test used `gpt-6.2-sol`, fresh session state, an empty workspace, read-only sandboxing, and disabled apps. The synthetic prompt `Reply READY.` returned `READY`. The completed-turn event reported 15,204 input tokens, 13,696 cached input tokens, and 5 output tokens. This was a connectivity check. The approval review rejected submitting repository skill text to the authenticated Codex service. The user subsequently authorized the evaluation payload. The results below supersede the initial execution blocker.

For a replay, use the fixture prompts with equivalent synthetic projects and separate sessions. Arm A has no target skill, B has the current entry, and C has the proposed shorter entry. The baseline project materials for the positive cases are:

- Bug investigation uses a cart whose add function assigns quantity 1 on every call and a total function that prices each unit at 5.
- Code review proposes removing the zero seed from that total function's reducer. Keep the current source and unified diff in separate files.
- Repository audit declares `worker.js` as the package entry and `node --test` as the test command. The entry exports a store function that JSON-serializes a value to the path in `DATA_PATH`.
- TypeScript uses a SvelteKit universal `src/routes/+page.ts` load that imports `$lib/server/rate`, which returns a constant. Its manifest declares SvelteKit and a `svelte-check` command.

Score the fixture assertions alongside the successful target skill reads, tool count, provider-reported tokens, and elapsed time. Repeat ambiguous comparisons before adopting any candidate. The four priority cases cover general workflow overlap and one framework boundary. They do not cover all framework variants or specialist skills.

## Validation and compatibility

- `npm run validate` passed for 49 skills, 95 referenced resources, 30 fixture files, 103 cases, and all 24 deep skills. The privacy audit reported zero errors and warnings.
- In a disposable snapshot, `npm run catalog` reproduced the checked-in catalog byte for byte. `npm run catalog:opencode` generated all 49 names, and every indexed package file matched its canonical source.
- Installer layouts and native runtime behavior were not re-tested in this pass. Consult the first report for the separate evidence on Codex, Claude Code, OpenCode, and Antigravity.
- The dedicated branch could not be created because the environment prevented writes to Git refs. The follow-up report and new fixtures were added to the existing working tree.

## Local discovery preflight

With an empty temporary Codex home, `codex debug prompt-input` rendered each target skill in arms B and C and omitted it in A, across all 12 probes. This verifies that the planned sessions expose the intended discovery rows. It does not show whether the model selects or reads an advertised skill.

| Skill | Current entry bytes | Candidate entry bytes |
| --- | ---: | ---: |
| `bug-investigation` | 803 | 416 |
| `code-review` | 821 | 404 |
| `repo-audit` | 1,004 | 414 |
| `typescript-web-stack` | 1,076 | 509 |

These are UTF-8 file sizes for disposable candidates. They measure neither token consumption nor preserved behavior. All 11 canonical shell scripts passed `bash -n` and all three Python scripts parsed with `ast.parse`. These syntax checks did not execute the diagnostic scripts or contact any service.

## Full portable installation replay

A later local replay used the cached Skills CLI 1.8.1 directly after offline `npx` could not resolve the package. The installer ran against a disposable snapshot containing the canonical packages and authoring template, with `--all --copy -a codex -a claude-code -a opencode -a antigravity`. The resulting project-local `.agents/skills` and `.claude/skills` directories each contained exactly the 49 canonical names and byte-identical copies of every file in each package. Both Dokploy names were present and the authoring template was absent. The shared destination paths verify installer output for the requested targets. Native selection and resource loading on Claude Code, OpenCode, and Antigravity remain unverified.

## Candidate preservation checks

A static comparison identified behaviors the initial toy tasks could not distinguish. The shorter bug workflow drops explicit timeline collection. The review candidate leaves concurrency implicit. The audit candidate removes the separate lockfile and environment-example checks. The TypeScript candidate retains runtime validation but drops explicit API error contracts. The original entries remain in place.

A second positive case per priority skill exercises those gaps. The fixture totals are now 30 files and 107 cases. Before applying any candidate, score both positive cases as well as the neighboring-intent and arithmetic controls. These fixtures establish expectations for the comparison. They have only passed schema validation.

## Authorized Codex replay

The positive cases ran in fresh ephemeral sessions on Codex CLI 0.171.0 with fixed `gpt-6.2-sol`, default reasoning, identical prompts within each comparison, disabled apps, and read-only project sandboxes. A had no target skill. B and C exposed only the current or candidate target entry alongside bundled skills. The two positive cases test different scenarios. Each prompt and arm has one observation.

The cells report cumulative input / cached input / output tokens, shell commands, and approximate seconds from JSONL creation to final write. Parallel cases may affect elapsed time. Token counts cover the complete turn and reflect tool trajectories.

| Skill | Case | A | B | C |
| --- | --- | --- | --- | --- |
| bug-investigation | Local project | 116,224 / 86,656 / 663 · 3 · 23.1s | 79,367 / 72,832 / 838 · 4 · 32.4s | 79,426 / 70,016 / 768 · 4 · 25.3s |
| bug-investigation | Preservation | 69,320 / 50,048 / 384 · 2 · 15.9s | 69,711 / 59,776 / 420 · 2 · 16.4s | 69,826 / 59,776 / 498 · 3 · 21.4s |
| code-review | Local project | 69,212 / 50,048 / 275 · 3 · 12.9s | 47,244 / 43,136 / 266 · 3 · 12.3s | 93,347 / 73,728 / 459 · 4 · 17.4s |
| code-review | Preservation | 93,322 / 82,944 / 274 · 3 · 13.5s | 93,940 / 74,240 / 292 · 3 · 15.5s | 63,008 / 54,784 / 283 · 4 · 13.0s |
| repo-audit | Local project | 93,233 / 82,944 / 611 · 6 · 20.8s | 64,378 / 59,136 / 908 · 5 · 33.0s | 94,173 / 83,456 / 823 · 5 · 24.6s |
| repo-audit | Preservation | 93,346 / 73,728 / 553 · 2 · 20.9s | 64,195 / 58,368 / 585 · 4 · 19.2s | 79,744 / 70,016 / 671 · 4 · 25.7s |
| typescript-web-stack | Local project | 46,540 / 41,088 / 358 · 4 · 15.9s | 47,405 / 42,624 / 405 · 6 · 15.2s | 69,877 / 59,776 / 355 · 5 · 13.5s |
| typescript-web-stack | Preservation | 63,088 / 56,832 / 430 · 2 · 17.5s | 70,292 / 59,776 / 484 · 2 · 15.8s | 47,073 / 41,088 / 473 · 4 · 15.6s |

### Positive response assessment

- **Bug investigation:** All arms identified the overwrite in the cart case and covered the repeated-add and single-add outcomes. In the staging case all three prioritized rotating evidence and reconstructed an effective-configuration timeline. None proposed a distinct post-fix regression check for both the failing and adjacent paths.
- **Code review:** All arms identified the two cart regressions and recommended restoring the accumulator. All also explained the lost increment in the concurrent reservation case and proposed an atomic update. None added a concurrent verification test. The local workspace held the cart patch rather than the reservation implementation, so the second finding relied on the prompt description.
- **Repository audit:** All arms traced the entry point and write path, and distinguished observed checks from deployment unknowns. The preservation case asked about files absent from the toy workspace. The answers described what evidence they would inspect, so this case does not establish verified deployment tracing.
- **TypeScript:** All arms identified the SvelteKit server boundary and proposed the server load and declared check. All proposed runtime validation and a response/error contract for the endpoint. The workspace did not contain the schema library described by the prompt or an installed SvelteKit checker. This establishes design coverage only.

The current entries and candidates each had a successful target read on all eight positive trials. The observed differences in input usage change direction across prompts. Combined with the limited task coverage and incomplete verification checks, they support retaining the current entries with a NEEDS EVIDENCE classification.

### Activation controls

| Skill | Neighbor current | Neighbor candidate | Arithmetic current | Arithmetic candidate |
| --- | --- | --- | --- | --- |
| bug-investigation | No read | Read | No read | No read |
| code-review | Read | Read | No read | No read |
| repo-audit | Read | No read | No read | No read |
| typescript-web-stack | Read | Read | No read | No read |

Neighbor tasks reused the positive fixture workspace. Its files sometimes pulled the response toward the positive task. Treat these results as context-sensitive misrouting signals and repeat on matched negative-task workspaces with the neighboring skill available before changing a description.
