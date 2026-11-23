---
name: smtp-production-debugging
description: Use for active outbound SMTP incidents with deferred queues, retries, timeouts, refusals or destination reachability failures. Diagnose DNS, TCP and SMTP layers with queue outcomes and controls. Use mail-delivery-observability for recurring reports.
---
# SMTP Production Debugging

## Workflow

1. Start read-only. Identify the active MTA/container, effective configuration, persistent log source and current queue. Define the window. Correlate queue IDs and report unique messages by final/current sent, deferred and bounced outcomes, oldest deferred age and separate attempt counts.
2. Classify the earliest proven failure as DNS, TCP before banner, SMTP session, temporary `4xx`, permanent `5xx` or post-acceptance. Group by recipient domain, MX hostname and IP. Distinguish persistent clusters from individual failures followed by alternate-MX success.
3. Compare healthy destinations from the same source IP and window, including another MX from the same provider when possible. For pre-banner failures, resolve MX/A/AAAA and run spaced TCP probes without sending mail. Use traceroute/MTR only as supporting evidence.
4. Separate facts from hypotheses. Require layer-specific evidence for blocking or upstream policy. Open `references/diagnostic-layers.md` for response interpretation and control design. Route identity/reputation work to `email-deliverability` and proven destination exceptions to `postfix-selective-relay`.
5. Recommend the smallest reversible remediation. Justify any flush, requeue, deletion, transport edit or restart. Verify queue recovery and final delivery independently of peer `250`.

Use read-only `scripts/analyze-postfix-log.py` for outcome/retry aggregates from one Postfix instance. Its last logged status per queue ID is an approximation for multi-recipient mail. Confirm per-recipient and current queue state separately. Use `scripts/smtp-connectivity-check.sh` for MX and TCP/25 probes. Use `assets/smtp-incident-report.md` for findings and escalation. Exclude recipient PII, message bodies and secrets. Redact incident identifiers and private support transcripts in reusable material.
