# Sender Authentication

Trace the real mail path before editing DNS. SPF must authorize the actual envelope sender path; DKIM must validate the signature actually emitted; DMARC evaluates alignment between RFC5322.From and a passing SPF or DKIM identity.

PTR should resolve the sending IP to a hostname, and that hostname should resolve forward to the same IP. HELO/EHLO should use a legitimate resolvable identity. Multiple DKIM signatures are acceptable only when each intentional signature has a valid selector and key.

Use TLS for transmission. Do not treat SPF/DKIM/DMARC passing as a guarantee of inbox placement; reputation, consent, rate and content remain separate signals.

Check receiver support before relying on newer policy tags. RFC 9989 uses a DNS Tree Walk for policy discovery and relaxed alignment. Older receivers can still implement RFC 7489 and use a Public Suffix List.

## Sources
- RFC 7208 (SPF): https://www.rfc-editor.org/rfc/rfc7208
- RFC 6376 (DKIM): https://www.rfc-editor.org/rfc/rfc6376
- RFC 9989 (DMARC policy and alignment, supersedes RFCs 7489 and 9091): https://www.rfc-editor.org/rfc/rfc9989
- RFC 9990 (aggregate reporting): https://www.rfc-editor.org/rfc/rfc9990
- RFC 9991 (failure reporting): https://www.rfc-editor.org/rfc/rfc9991
