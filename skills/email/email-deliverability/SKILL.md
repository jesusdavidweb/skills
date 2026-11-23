---
name: email-deliverability
description: Use to diagnose outbound sender authentication, reputation, spam placement, or provider policy rejections and throttling. Verify SPF, DKIM, DMARC, PTR, HELO and TLS. Route pre-banner reachability incidents to smtp-production-debugging.
---
# Email Deliverability

## Workflow

1. Capture the complete SMTP response or DSN and delivered authentication headers where available. Trace the actual egress MTA, relay and public IP through sockets, containers, configuration and headers.
2. Route pre-banner DNS/TCP failures and recurring destination reachability clusters to `smtp-production-debugging`. Use `postfix-billionmail` for local MTA faults and `postfix-selective-relay` for an established destination routing exception.
3. Check forward/reverse DNS, HELO/EHLO, TLS, envelope/header identities, SPF, each emitted DKIM signature and selector, and DMARC policy and alignment. Maintain one SPF policy per hostname.
4. Use exact SMTP response text to classify identity, reputation, throttling, content, recipient and other policy failures. Check current provider requirements and sending patterns before infrastructure changes.
5. Change one causal variable at a time and retest authentication and SMTP results. Verify placement separately from relay acceptance (`250`).

## Conditional resources

- Identity and alignment → `references/authentication.md`.
- Reputation or SMTP policy classification → `references/smtp-reputation.md`.
- Provider-specific guidance → `references/gmail.md`, `references/yahoo.md` or `references/microsoft.md` for the affected provider.
- Use read-only `scripts/dns-audit.sh` for records and `scripts/smtp-tls-check.sh` for STARTTLS on an explicit SMTP endpoint (requires OpenSSL and GNU timeout). Treat the result as a handshake diagnostic. For authenticated TLS checks, validate the expected hostname and trust chain explicitly.

Document evidence, changes and retest results in `assets/deliverability-report.md`. Keep reusable reports free of credentials, recipient PII, private domains/IPs and customer incident transcripts.
