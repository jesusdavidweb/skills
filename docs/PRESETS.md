# Skill Presets

<!-- Generated from catalog/presets.json via `npm run presets:docs`. Do not edit manually. -->

Install only the skills you need to keep agent context lean. Keep `core-global` installed globally (`-g`) and install domain presets per project.

## Overview

| Preset | Scope | Skills | Est. metadata tokens | % of 20k AGY cap | Description |
| --- | --- | --- | --- | --- | --- |
| `core-global` | `global` | 7 | ~386 | 1.9% | Universal engineering workflows safe to keep installed globally across all repositories. |
| `wordpress` | `project` | 6 | ~428 | 2.1% | WordPress and WooCommerce auditing, incident debugging, hardening, Bricks, and WP-CLI operations. |
| `web-app` | `project` | 6 | ~397 | 2.0% | TypeScript web engineering, Core Web Vitals, webhooks, caching, localization, and releases. |
| `cloudflare` | `project` | 4 | ~257 | 1.3% | Cloudflare Workers, D1/KV/R2/Queues/Durable Objects, Zero Trust Access, DNS, caching, and migrations. |
| `infra` | `project` | 7 | ~467 | 2.3% | Docker/Compose, Dokploy, Linux VPS/Nginx/CloudPanel, observability, backups, DNS, and releases. |
| `security` | `project` | 5 | ~371 | 1.9% | Web app security, OAuth/OIDC, payment flows, secret management, and prompt-injection defense. |
| `email` | `project` | 5 | ~393 | 2.0% | Outbound email deliverability, SMTP debugging, Postfix/BillionMail, selective relay, and observability. |
| `product-seo` | `project` | 6 | ~386 | 1.9% | Technical SEO/LLM discoverability, analytics, UX audits, Figma design systems, affiliate, and Webflow. |
| `ai-agents` | `project` | 6 | ~406 | 2.0% | MCP server development, plugin packaging, prompt-injection defense, coding prompts, agent handoffs, and skill authoring. |
| `automation-data` | `project` | 3 | ~186 | 0.9% | Event-driven integrations, webhooks, PostgreSQL/Supabase, n8n orchestration, and Python automation. |

> **Antigravity budget note:** Antigravity enforces a dedicated **20,000-token** `Rules` budget and a separate **20,000-token** `Other Customizations` budget shared across **Skills** (`name` + path + `description`), custom subagents, workflows, and MCP tools. Even the heaviest recommended combination (`core-global` + `infra` + `wordpress`, 20 unique skills) uses only **~1281 tokens (6.4%)**, leaving generous headroom for MCP servers.

## Install commands

### `core-global` (Global)

Universal engineering workflows safe to keep installed globally across all repositories.

```bash
npx skills add jesusdavidweb/skills -g -y --skill repo-audit bug-investigation code-review testing-strategy github-delivery production-change dependency-architecture-review
```

Skills: `repo-audit`, `bug-investigation`, `code-review`, `testing-strategy`, `github-delivery`, `production-change`, `dependency-architecture-review`

### `wordpress` (Project (run inside the target repository))

WordPress and WooCommerce auditing, incident debugging, hardening, Bricks, and WP-CLI operations.

```bash
npx skills add jesusdavidweb/skills -y --skill wordpress-deep-audit wordpress-incident-debugging wordpress-security-performance woocommerce-engineering bricks-frontend wp-cli-database-ops
```

Skills: `wordpress-deep-audit`, `wordpress-incident-debugging`, `wordpress-security-performance`, `woocommerce-engineering`, `bricks-frontend`, `wp-cli-database-ops`

### `web-app` (Project (run inside the target repository))

TypeScript web engineering, Core Web Vitals, webhooks, caching, localization, and releases.

```bash
npx skills add jesusdavidweb/skills -y --skill typescript-web-stack web-quality-audit api-webhook-integration cdn-cache-strategy localization-i18n release-engineering
```

Skills: `typescript-web-stack`, `web-quality-audit`, `api-webhook-integration`, `cdn-cache-strategy`, `localization-i18n`, `release-engineering`

### `cloudflare` (Project (run inside the target repository))

Cloudflare Workers, D1/KV/R2/Queues/Durable Objects, Zero Trust Access, DNS, caching, and migrations.

```bash
npx skills add jesusdavidweb/skills -y --skill cloudflare-platform cloudflare-access-dns-security cdn-cache-strategy domain-dns-migration
```

Skills: `cloudflare-platform`, `cloudflare-access-dns-security`, `cdn-cache-strategy`, `domain-dns-migration`

### `infra` (Project (run inside the target repository))

Docker/Compose, Dokploy, Linux VPS/Nginx/CloudPanel, observability, backups, DNS, and releases.

```bash
npx skills add jesusdavidweb/skills -y --skill docker-dokploy dokploy-production vps-nginx-cloudpanel observability-incident-response backup-disaster-recovery domain-dns-migration release-engineering
```

Skills: `docker-dokploy`, `dokploy-production`, `vps-nginx-cloudpanel`, `observability-incident-response`, `backup-disaster-recovery`, `domain-dns-migration`, `release-engineering`

### `security` (Project (run inside the target repository))

Web app security, OAuth/OIDC, payment flows, secret management, and prompt-injection defense.

```bash
npx skills add jesusdavidweb/skills -y --skill web-app-security oauth-oidc-auth-integration payment-flow-security secret-management prompt-injection-defense
```

Skills: `web-app-security`, `oauth-oidc-auth-integration`, `payment-flow-security`, `secret-management`, `prompt-injection-defense`

### `email` (Project (run inside the target repository))

Outbound email deliverability, SMTP debugging, Postfix/BillionMail, selective relay, and observability.

```bash
npx skills add jesusdavidweb/skills -y --skill email-deliverability smtp-production-debugging postfix-billionmail postfix-selective-relay mail-delivery-observability
```

Skills: `email-deliverability`, `smtp-production-debugging`, `postfix-billionmail`, `postfix-selective-relay`, `mail-delivery-observability`

### `product-seo` (Project (run inside the target repository))

Technical SEO/LLM discoverability, analytics, UX audits, Figma design systems, affiliate, and Webflow.

```bash
npx skills add jesusdavidweb/skills -y --skill seo-llm-discoverability analytics-measurement product-ux-audit figma-design-system affiliate-content-platform webflow-engineering
```

Skills: `seo-llm-discoverability`, `analytics-measurement`, `product-ux-audit`, `figma-design-system`, `affiliate-content-platform`, `webflow-engineering`

### `ai-agents` (Project (run inside the target repository))

MCP server development, plugin packaging, prompt-injection defense, coding prompts, agent handoffs, and skill authoring.

```bash
npx skills add jesusdavidweb/skills -y --skill mcp-server-development agent-plugin-packaging prompt-injection-defense ai-agent-handoff agent-prompt skill-authoring
```

Skills: `mcp-server-development`, `agent-plugin-packaging`, `prompt-injection-defense`, `ai-agent-handoff`, `agent-prompt`, `skill-authoring`

### `automation-data` (Project (run inside the target repository))

Event-driven integrations, webhooks, PostgreSQL/Supabase, n8n orchestration, and Python automation.

```bash
npx skills add jesusdavidweb/skills -y --skill event-driven-data api-webhook-integration python-automation
```

Skills: `event-driven-data`, `api-webhook-integration`, `python-automation`

## Zero-clone CLI & OpenCode V2 feeds

Install any preset or audit your local Antigravity skill footprint without cloning the repository (Node.js >= 22):

```bash
npx --yes github:jesusdavidweb/skills --list
npx --yes github:jesusdavidweb/skills core-global --global --run
npx --yes github:jesusdavidweb/skills wordpress --run
npx --yes github:jesusdavidweb/skills --doctor
```

Or subscribe in OpenCode V2 (`~/.config/opencode/opencode.jsonc`) to only the presets you need instead of the full catalog:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "skills": [
    "https://skills.jesusdavid.net/presets/core-global/",
    "https://skills.jesusdavid.net/presets/wordpress/"
  ]
}
```

Available OpenCode V2 preset URLs: `https://skills.jesusdavid.net/presets/<preset>/` (for example `core-global`, `wordpress`, `web-app`, `cloudflare`, `infra`, `security`, `email`, `product-seo`, `ai-agents`, `automation-data`).

From a local checkout, you can also run:

```bash
npm run preset -- --list
npm run preset -- core-global --global --run
npm run preset -- wordpress --run
npm run doctor
```
