# Security

## Authentication
- Passwords: bcrypt (cost 12) via `bcryptjs` (pure JS, no native build). Policy: 8–72 chars, a letter and a number.
- Access token: JWT HS256, 15 min, held **in memory** by the SPA.
- Refresh token: JWT in an `HttpOnly`, `SameSite=Strict`, `Secure` (production) cookie scoped to `/api/v1/auth`. Only its SHA-256 is stored. Every refresh **rotates** the token; presenting an already-used token revokes the whole family (theft detection). Concurrent refreshes are resolved with an atomic flag flip.
- Login does equal work for unknown emails (timing) and returns one generic error.
- Password reset: random 256-bit token, stored hashed, 30-minute expiry, single use, revokes all sessions.
- Deactivated users are rejected on the next request because `authenticate` loads the user each time.

## Authorization
Central permission map + `authorize()` per route. Resource ownership is checked server-side (orders, bookings) and returns 404 to avoid id probing. Staff cannot demote or disable themselves.

## HTTP protections
Helmet headers, CORS allow-list with credentials, JSON body limit 50 KB, global and stricter auth rate limits, `hpp`, request timeout (30 s), request-id on every response, `x-powered-by` removed. NoSQL injection: keys starting with `$` or containing `.` are stripped from body/query/params **and** every input is parsed by Zod, which rejects objects where strings are expected. User text used in regexes is escaped. CSRF: cookie endpoints require a same-origin `Origin` header when present, on top of `SameSite=Strict` and a JSON-only API. XSS: React escapes output; no `dangerouslySetInnerHTML` is used.

## Data integrity
Server-side pricing, atomic stock updates, soft deletes, `select:false` on secrets, logger redacts keys containing pass/token/secret/cookie. Errors never include stack traces in production responses.

## Secrets
Everything comes from environment variables, validated at boot (the process exits on missing or short secrets). `.env` is git-ignored; only `.env.example` is committed. The frontend contains no secrets.

## Known gaps (do before going live)
- Payments are not processed. Integrate a provider and verify webhooks.
- No email sender: reset links are logged in development only.
- No file uploads (product images are static paths), so no upload surface yet.
- Add MFA for admin accounts, and run `npm audit` in CI.
- Account lockout beyond the IP rate limit is not implemented.
