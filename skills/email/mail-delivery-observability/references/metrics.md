# Mail Delivery Metrics

Prefer message-level state over log-line volume.

## Core dimensions
- observation window;
- unique queue ID;
- final/current status: sent, deferred, bounced;
- attempt count;
- queue age;
- recipient domain in private telemetry, or privacy-preserving destination group in shared reports;
- MX hostname/provider family;
- failure layer: DNS, TCP, SMTP 4xx, SMTP 5xx;
- route: direct or relay.

## Useful alerts
Alert when patterns persist across unique messages or exceed a baseline: repeated failures to the same MX, increasing deferred-message rate, old queue age, provider 4xx spikes, relay authentication/acceptance failures, or unexpected route-volume changes.

Do not page solely on raw timeout-line count, one failed MX attempt that later succeeds through another MX, or intermediate traceroute loss.

## Breakdowns

Measure timeout and refusal by unique queue ID and MX. Track SMTP 4xx and 5xx separately by provider/MX. Use an evidence-backed provider mapping and retain unresolved queue IDs when the observation window ends before a final outcome. For direct and relay cohorts, calculate success against each cohort's unique-message volume. Assess a lone SMTP rejection using the response semantics before escalating.
