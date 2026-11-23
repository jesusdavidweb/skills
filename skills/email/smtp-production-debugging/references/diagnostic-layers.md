# SMTP Diagnostic Layers

Diagnose the earliest layer with direct evidence. Later-layer explanations cannot cause an earlier-layer failure.

| Layer | Evidence | Typical interpretation |
|---|---|---|
| DNS | MX/A/AAAA lookup fails | resolver, authoritative DNS or destination publication issue |
| TCP | timeout/refusal before banner | reachability, filtering, unavailable listener, path issue or tarpitting candidate |
| SMTP session | banner/EHLO/TLS failure | SMTP service or negotiation problem |
| SMTP temporary | 4xx | throttling, greylisting, temporary policy/resource issue |
| SMTP permanent | 5xx | recipient, authentication, content or permanent policy rejection |
| post-acceptance | remote 250 but no inbox delivery | downstream filtering/delivery; investigate separately |

## Evidence discipline

Correlate Postfix events by queue ID. One deferred message may generate many connection attempts and log lines. Report unique messages and attempts separately.

Use controls from the same source host/IP and observation period. A healthy unrelated destination disproves a universal outbound failure but does not prove every destination path is healthy.

Traceroute/MTR is supporting evidence only. Intermediate nodes may suppress probes while forwarding production TCP normally.

Keep findings in three buckets: confirmed facts, evidence-supported hypotheses, and unproven hypotheses requiring upstream/destination telemetry.

## Interpretation and controls

Record the probe result as connected/banner, timeout, refusal or explicit network error. A refusal indicates an active rejection or unavailable listener. A timeout leaves filtering, blackholing, unavailable destination or pre-banner tarpitting as hypotheses. A documented rate limit alone does not explain a TCP timeout. Compare persistence and equivalent controls before attributing either to the sender IP or a specific upstream policy.

Inspect exact text and retry behavior for temporary responses such as 421, 450 and 451. Permanent responses such as 550, 552 and 554 prove that the SMTP session reached a rejection stage. A relay 250 indicates acceptance at that hop. Verify final delivery independently.

Use healthy unrelated MXes and another MX in the same provider family when possible. Include temporary and permanent response counts, and check final queue outcomes across alternate targets. Use `postfix-billionmail` for effective runtime and persistent configuration discovery.
