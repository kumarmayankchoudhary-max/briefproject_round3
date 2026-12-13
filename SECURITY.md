# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| 0.4.x (`main`) | Yes |
| < 0.4.0 | No |

## Threat Model (Short)

1. **Pasted text is untrusted:** escaped before DOM rendering and wrapped in randomized per-request markers before any model call.
2. **Model output is untrusted:** validated against a strict JSON schema, quote-verified on the server, and quote-verified again in the browser; nothing is auto-accepted.
3. **Zero persistence:** no accounts, cookies, analytics, or browser storage; the server sets `Cache-Control: no-store` and never logs request text or model output.
4. **Opt-in AI & sensitive-data guard:** AI mode stays disabled unless `ANTHROPIC_API_KEY` is configured and the user opts in; email addresses, phone numbers, and key-like tokens require explicit confirmation.
5. **Rate limiting & spending caps:** per-IP rate limiting (memory or Upstash Redis) plus a programmatic daily cap (`AI_DAILY_LIMIT`) and output token ceiling (`AI_MAX_TOKENS`). Always configure a provider-level spending cap and a Vercel WAF rule on `/api/propose`.

## Reporting a Vulnerability

Please report security vulnerabilities responsibly **without** posting exploit details or real client data in public issues:

1. **Preferred:** Open a private **Security Advisory** on GitHub (`Security` tab → `Advisories` → `Report a vulnerability`).
2. **Fallback:** If private advisories are unavailable, open a minimal GitHub issue asking for a private contact channel without including reproduction payloads, keys, or client text.

Please include affected file/endpoint, reproduction steps with synthetic input only, and potential impact. We aim to acknowledge reports within 72 hours and ship a fix or mitigation promptly.
