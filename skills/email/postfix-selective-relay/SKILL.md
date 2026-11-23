---
name: postfix-selective-relay
description: Use to route specific proven-problematic or explicitly designated Postfix recipient domains through an authenticated relay while keeping direct SMTP as default. Configure persistent transport maps and verify both routed and direct delivery.
---
# Postfix Selective Relay

## Workflow

1. Require persistent destination-specific evidence or an explicit business routing requirement for each domain. Use `smtp-production-debugging` to classify unexplained DNS/TCP failures, SMTP `4xx` deferrals and permanent `5xx` responses. Never use another relay to evade permanent recipient or policy rejection.
2. Inspect effective `transport_maps`, `relayhost`, sender-dependent routing, SASL and TLS. Locate and back up the durable configuration source. Have a rollback path before edits.
3. Route only listed destinations through a transport map. Preserve direct delivery as default. Use documented authenticated submission settings and keep credentials out of Git, examples and logs.
4. Re-check SPF, relay DKIM, DMARC alignment, accepted identities, envelope/header behavior and TLS. Rebuild and query maps as required by the backend, validate effective configuration before reload and verify persistence after container recreation or configuration regeneration.
5. Send controlled tests to a mapped domain and an unmapped control. Match queue IDs to logs proving the relay and direct paths respectively. Verify downstream delivery separately from relay `250` acceptance. Monitor outcomes by path and expand only with evidence.

Open `references/transport-maps.md` for map design, fallback risks and authentication checks. Use read-only `scripts/validate-transport-map.sh` for inspection and optional `postmap -q`. Report the mapping, both control results and remaining delivery uncertainty without exposing credentials or customer data.
