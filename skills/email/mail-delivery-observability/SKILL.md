---
name: mail-delivery-observability
description: Use to design recurring outbound mail dashboards, reports and alerts from Postfix queue outcomes, retry and age trends, MX/provider groups and delivery paths. Send active transport incidents to smtp-production-debugging.
---
# Mail Delivery Observability

## Workflow

1. Identify authoritative mail logs, rotation boundaries and the current queue. Set the observation window and correlate by queue ID. Count unique outbound messages separately from attempts and retries.
2. Report final or current sent, deferred, bounced and unresolved counts and rates against the unique-message denominator. Include attempts per queue ID and oldest deferred age.
3. Group failures by recipient domain, MX hostname/IP and evidence-backed provider family. Separate DNS and pre-banner TCP failures from SMTP `4xx` and `5xx`. Where multiple outbound paths exist, report direct and relay volumes and outcomes separately.
4. Alert on persistent failures across unique messages, queue age, material departures from baseline or route changes. Exclude raw retry-line counts, isolated ICMP loss and transient MX failures followed by alternate-MX success as standalone triggers. Route incident diagnosis to `smtp-production-debugging`.
5. Reconcile counts with source logs and queue state. Preserve timestamps, queue IDs, outcomes, MX/provider, response class and age/latency for escalation. Hash or redact recipient addresses where possible. Exclude bodies, credentials and private incident transcripts from dashboards and reusable fixtures.

Open `references/metrics.md` for breakdowns and alert design. Use `assets/monitoring-dashboard.md` for the dashboard or recurring report. For effective MTA inspection use `postfix-billionmail`, for alternate transport changes use `postfix-selective-relay`, and for sender policy analysis use `email-deliverability`.
