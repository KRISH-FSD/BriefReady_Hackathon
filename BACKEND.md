# Optional backend guide

The first release can run as a static site. Create a server only when an adopted feature needs it. Architecture Two section 9 owns the wire contract.

| Mode | Boundary |
|---|---|
| Rules | Browser only. Verify no client content leaves the device. |
| Local | Same-origin loopback companion with host and origin validation. Restrict runtime destinations. |
| Cloud | HTTPS server endpoint with explicit user opt-in and preview of outgoing text. Keep provider credentials server-side. |

For POST /api/analyse validate version, run ID, source ID and approved text. Enforce section 9 limits before parsing large bodies. Apply rate and concurrency limits, cancellation and timeout. Validate model responses and return candidates only. Do not accept arbitrary provider URLs.

Map invalid input to 400, oversized input to 413, throttling to 429 and upstream failures to 502–504. Return safe error codes without raw payloads. Never log request text or keys. No automatic retries or provider switching.

Before enabling a mode, verify consent, restricted origins, secret isolation, timeout, malformed responses, cancellation and rules-only recovery. Document actual configuration names without values in setup instructions. Record provider details in [disclosures](DISCLOSURES.md).
