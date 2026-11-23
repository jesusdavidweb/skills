---
name: postfix-billionmail
description: Use for Postfix and BillionMail runtime, queue, logging and configuration work. Inspect host versus container ownership, persistent mounts, routing, TLS, SASL and Rspamd/DKIM. Route destination reachability incidents to smtp-production-debugging.
---
# Postfix and BillionMail

## Workflow

1. Start read-only. Identify the active SMTP listener from sockets and container mappings. Inspect runtime mounts for effective and persistent configuration, spool and authoritative logs. BillionMail logs may live in mounted container storage outside the host journal.
2. Capture `postconf -n` or the effective equivalent. Inspect relevant `relayhost`, `transport_maps`, sender-dependent routing, `myhostname`, `mydestination`, networks, SASL, TLS, DNS and `inet_protocols`. Check Rspamd/DKIM for duplicate domain/selector configuration and verify DNS. If IPv6 is active, check its PTR, SPF, identity and deliverability separately.
3. Trace queue IDs across Postfix, filters and signing components. Count retries separately and inspect final outcomes across alternate MX attempts. Record queue state and oldest deferred age before considering flush, requeue or deletion. Never purge queues globally during diagnosis.
4. Use `smtp-production-debugging` for destination timeout/refusal clusters and controls. Use `postfix-selective-relay` for deterministic alternate routing once the destination is established.
5. Back up persistent configuration, edit the durable source used by BillionMail, and validate effective settings before reload. Verify behavior after reload and persistence after container recreation when safe.

Report the active instance, authoritative paths, effective settings, queue evidence and verification. Exclude credentials, message bodies, recipient PII and private incident data from reusable reports.
