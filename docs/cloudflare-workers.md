# Cloudflare Workers migration (payment / admin / AI API)

`worker/index.mjs` is the Cloudflare Workers version of `api/index.mjs`.
`/api/*` requests go to the Worker; everything else is served from the
static `dist` assets (`ASSETS` binding). Routes and response shapes match
the Vercel version: payment config/create/status/webhook, subscription
verify, admin auth, settings, centers, and the Gemini AI endpoints
(Gemini is called via REST, no SDK).

## Before production deploy

1. Create a KV namespace and add it to `wrangler.jsonc` as binding
   `PORTAL_KV` (see comment in that file). Without KV, settings, centers
   and orders are in-memory only and reset when the Worker restarts.
   Payment status can still recover from MixPay by reference search.
2. In Cloudflare dashboard → Worker `st-form-fillup` → Settings →
   Variables and Secrets, set (copy values from Vercel, never commit):
   `GEMINI_API_KEY`, `APP_URL` (= `https://mauliservices.in`),
   `MIXPAY_API`, `MIXPAY_KEY`, `MIXPAY_WEBHOOK_SECRET`,
   `ADMIN_ID`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`.
   Optional: `GEMINI_MODEL` to override the default model.
3. In AmPay/MixPay dashboard set webhook URL to
   `https://mauliservices.in/api/payment/webhook`, and allow redirect /
   embedded-checkout origin `https://mauliservices.in`
   (and `https://www.mauliservices.in` if used).
4. Build command stays `npm run build` (output `dist`); deploy with
   Wrangler using `wrangler.jsonc`.

Note: admin passwords created through the old setup flow used scrypt;
the Worker uses PBKDF2, so set `ADMIN_PASSWORD` as a secret instead of
relying on a previously stored credential.

## Admin panel ID/password not accepted

- The Worker checks `ADMIN_ID` / `ADMIN_PASSWORD` secrets first. If
  `ADMIN_PASSWORD` is set in Cloudflare, that exact password (and
  `ADMIN_ID`, default `admin`, case-insensitive) is the login; the
  in-app setup/change-password flow is disabled in that mode.
- A password created earlier through the setup screen on Vercel was
  stored in ephemeral/file storage and does not carry over to
  Cloudflare. That is the most likely reason an old password fails.
- Fix: in Cloudflare dashboard → Worker `st-form-fillup` → Settings →
  Variables and Secrets, set `ADMIN_ID` and `ADMIN_PASSWORD` to values
  Prashant chooses (copy from Vercel env if he wants the same ones),
  also set `ADMIN_SESSION_SECRET` to a long random value, then redeploy
  and log in with that ID/password. Never share the values in chat.
- Alternative: leave `ADMIN_PASSWORD` unset, bind `PORTAL_KV`, open the
  admin panel once and use the first-time setup screen to create the
  password; it is then stored hashed (PBKDF2) in KV.
- Check which mode is active: `GET /api/admin/auth/status` returns
  `configuredViaEnv` / `needsSetup` / `adminIdHint` (no password).
