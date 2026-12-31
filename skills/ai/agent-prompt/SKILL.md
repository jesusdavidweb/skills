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

## Compose the assignment

1. Open with the desired result. Put hard limits before any action instructions. Identify applicable production boundaries, push-triggered autoDeploy, data that must survive and actions reserved for final confirmation. Treat a push that deploys as a deployment. Never include secret values, even in examples or logs. Name the environment variable and where the user supplies it. Do not invent missing names or locations.
2. Describe the problem precisely, who encounters it, why it matters and what should happen in relevant scenarios. Specify what is in scope, what stays untouched, what must be removed completely rather than hidden and what remains manual. Include only relevant distinctions. Leave implementation to the agent. Prescribe files, schemas, libraries or tools only when genuinely constrained.
3. Ask the agent to inspect the actual repository or system before implementing. If reality differs, report the discrepancy and its implications before acting on the affected assumption. Ask for clarification when it changes scope, risk or authorization. Preserve diagnosis-only and proposal-only boundaries.
4. Define observable acceptance checks in the UI, API or system behavior. Scale verification to risk, from reproducing a single interaction to checking data integrity and recovery on an authorized environment. A passing build alone is insufficient. Close by requesting a concise report of changes, checks passed with evidence, anything deliberately untouched, failed or unrun checks and outstanding work, including the user's manual steps.

Read the prompt once as a new recipient. Remove boilerplate and unsupported assumptions without losing constraints or testable outcomes.
