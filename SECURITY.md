# Threat model (short)
1. Pasted text is untrusted: it is escaped before display and wrapped in random markers before any model call.
2. Model output is untrusted: strict schema, exact-quote check on the server and again in the browser; nothing is auto-accepted.
3. Nothing is stored: no accounts, cookies or browser storage; the server never logs request text or model output.
4. AI mode is opt-in and warns before sending email-, phone- or key-like text; the provider controls its own retention.
5. Rate limiting is best effort (per serverless instance unless Upstash is configured); add a Vercel WAF rule.
6. Report issues through GitHub issues without including real client data.
