# Skill Activation Boundaries

Evals exist primarily to prevent broad descriptions from stealing work from a more specific neighboring skill.

Key boundaries:

| Broad / related | Prefer specific skill when... |
| --- | --- |
| `wordpress-deep-audit` | `wordpress-incident-debugging` for an active failure; `wordpress-security-performance` for targeted hardening/performance work |
| `web-quality-audit` | `seo-llm-discoverability` when crawl/index/search is the primary objective |
| `api-webhook-integration` | `payment-flow-security` for money/order transitions; `event-driven-data` for multi-system delivery/reconciliation architecture |
| `web-app-security` | `oauth-oidc-auth-integration`, `secret-management`, or `prompt-injection-defense` when those are the primary problem |
| `docker-dokploy` | `dokploy-production` for a specific live Dokploy rollout/verification; `vps-nginx-cloudpanel` for host-native Nginx/PHP/CloudPanel problems |
| `bug-investigation` | `observability-incident-response` for logs/metrics/traces/alerting & timeline reconstruction; a domain incident skill when the failing system is known |
| `testing-strategy` | `code-review` when the task is reviewing an implementation rather than planning/adding test coverage |
| `cloudflare-access-dns-security` | `domain-dns-migration` when moving domains/DNS/hosting across providers; `cdn-cache-strategy` for general HTTP cache-key/invalidation design |
| `wordpress-security-performance` | `web-quality-audit` for non-WordPress Core Web Vitals, accessibility, and frontend runtime audits |
| `email-deliverability` | `smtp-production-debugging` for pre-banner TCP timeouts/retry clusters; `postfix-billionmail` for local MTA runtime; `postfix-selective-relay` for transport-map rerouting; `mail-delivery-observability` for delivery KPIs/alerts |

Each JSON fixture must contain at least one positive and one negative activation case. `scripts/validate-evals.ts` also verifies all deep skills have fixtures and all `alsoConsider` references point to real skills.
