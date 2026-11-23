# Selective Postfix Transport Maps

Use destination-based transport maps when only known recipient domains require an alternate relay.

Conceptual configuration (adapt map type/path to the active system):

```text
transport_maps = hash:/etc/postfix/transport
```

```text
example-problem.test    smtp:[relay.example.net]:587
.example-problem.test   smtp:[relay.example.net]:587
```

Then build the map with the map backend required by the installation, validate with `postmap -q`, and reload Postfix only after confirming the persistent source of configuration.

## Safety
- Keep default direct delivery unchanged unless a global relay is explicitly desired.
- Do not route arbitrary 5xx recipient/policy failures through a second provider.
- Store SASL credentials outside source control with restrictive permissions.
- Re-check SPF, relay DKIM and DMARC alignment after changing egress infrastructure.
- In managed/containerized stacks, edit the durable configuration source and verify container recreation persistence.

## Failure semantics

A generic fallback can introduce loops, duplicate delivery or unintended relay volume. Classify DNS/TCP failures before changing routes. Preserve provider-specific retry semantics for temporary SMTP responses. Permanent recipient and policy failures require diagnosis rather than retransmission through a second provider.

Use the relay provider's current submission host, port and secret mechanism. Verify the allowed sender, envelope and header identity, TLS and authenticated submission. Keep a single SPF policy per hostname after authorizing new egress.

For authenticated submission, match the SASL credential key to the configured relay next hop, including brackets and port. Scope mandatory, peer-verified TLS to that next hop in `smtp_tls_policy_maps`; verify the relay name and trust chain. Postfix's `encrypt` level requires TLS but allows an untrusted or mismatched certificate. Keep direct Internet delivery policy separate.

## Sources
- https://www.postfix.org/SASL_README.html
- https://www.postfix.org/TLS_README.html
