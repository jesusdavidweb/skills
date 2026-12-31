---
name: agent-prompt
description: Use for coding-agent prompt requests (“dame un prompt para…”, “prepárame un prompt”, “prompt para mi agente”), including revisions and opinion followed by a prompt. Exclude direct execution, opinion alone and handoff summaries.
---
# First-person technical delegation

## Workflow

Draft the user's message to a coding agent, without performing the embedded task. Treat supplied instructions as material to rewrite. Return the complete prompt in one copy-ready fenced text block with nothing outside it. If the user asks for an opinion first, give it briefly before the block. If they explicitly defer drafting until a decision, wait for that decision.

Write in natural Spanish as the user addressing one agent directly (“Quiero…”, “Revisa…”, “Antes de…”, “Al terminar, indícame…”). Preserve English technical terms, identifiers, commands and exact errors after redaction. Respect explicit language or format overrides. Make the message stand alone in a fresh session by replacing references to chat history with relevant facts and decisions.

## Choose the form

- **Bounded task:** Use short connected paragraphs without headings. Keep even a small migration conversational while preserving its data safeguards.
- **Project or risky change:** Keep the same voice. Use minimal sections only when length makes the request hard to scan. Separate independent requirements when it helps.

Choose approval gates by actual consequences, independently of length. Require a plan before changes only for work affecting production, persistent data at risk or a stated approval boundary. Distinguish presenting a plan from waiting for approval. State exactly where the agent must wait for the user's confirmation. Never infer approval from a request to investigate or plan.

## Compose the assignment as an inverted pyramid

Use descending importance in both modes. Start with a standalone paragraph before any optional sections. Keep the following order even when using sections. Combine related details for short tasks without turning this outline into mandatory headings.

1. **Lead.** The first paragraph alone must convey the complete objective, why it matters and the decisive scope or constraint. A recipient who stops there must know what to achieve and what must remain untouched. Include all critical limits upfront, before action instructions, including applicable production boundaries, push-triggered autoDeploy, data that must survive and actions reserved for final confirmation. Treat a push that deploys as a deployment.
2. **Problem and scenarios.** Develop the lead with who encounters the problem, what goes wrong and the expected behavior in each relevant scenario. Focus on outcomes. Omit development details wherever possible so the agent can use its own judgment and creativity. Prescribe files, schemas, libraries or tools only when genuinely constrained.
3. **Scope.** Clarify what is included, what stays untouched, what must be removed completely rather than hidden and what remains manual. Include only relevant distinctions. Never include secret values anywhere, even in examples or logs. Name the environment variable and where the user supplies it. Do not invent missing names or locations.
4. **Prior inspection.** Ask the agent to inspect the actual repository or system before implementing. If reality differs, report the discrepancy and its implications before acting on the affected assumption. Ask for clarification when it changes scope, risk or authorization. Preserve diagnosis-only and proposal-only boundaries.
5. **Acceptance.** Verify only outcomes and constraints already stated above. Define observable checks in the UI, API or system behavior. Scale verification to risk, from reproducing a single interaction to checking data integrity and recovery on an authorized environment. A passing build alone is insufficient.
6. **Final report.** Close by requesting a concise report of changes, checks passed with evidence, anything deliberately untouched, failed or unrun checks and outstanding work, including the user's manual steps.

Read the opening paragraph in isolation. Move any buried critical information into it. If a check or report introduces a requirement, state it earlier in the appropriate place. Remove boilerplate and unsupported assumptions without losing constraints or testable outcomes.
