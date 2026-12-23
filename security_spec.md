# Security Specification — Portal Config & Center Sync

## Data Invariants
1. `portalConfig/public` is readable by all browsers (`get` only; no `list`) so site look, branding, watermark, and public payment settings match across every computer.
2. `portalConfig/public` MUST NEVER contain `adminPassword`, `adminId`, `MIXPAY_KEY`, `MIXPAY_WEBHOOK_SECRET`, or any unknown shadow keys.
3. Only a verified admin (`isAdmin()` checking `request.auth.token.email_verified == true` for `prashantbhoye098@gmail.com` or an `/admins/{uid}` doc) may write `portalConfig/public`.
4. `updatedBy` MUST equal `request.auth.uid`, and `updatedAt` MUST equal `request.time`.
5. `subscribedCenters/{centerId}` contains operator PII and center credentials; `get`, `list`, `create`, `update`, and `delete` are strictly restricted to `isAdmin()`.
6. `admins/{adminUid}` cannot be created, updated, or deleted from client SDKs (prevents privilege escalation).
7. All document IDs are validated by `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## Dirty Dozen Adversarial Payloads (all must return PERMISSION_DENIED)
1. Unauthenticated write to `portalConfig/public`.
2. Authenticated non-admin write to `portalConfig/public`.
3. Spoofed admin email with `email_verified: false` writing `portalConfig/public`.
4. Shadow field injection: writing `adminPassword: "hacked"` or `mixpayKey: "mpk_..."` inside `portalConfig/public`.
5. Nested secret key injection inside `portalConfig/public.payment` (e.g. `payment.mixpay.apiKey` or `payment.razorpay`).
6. Identity spoofing: setting `updatedBy` to another user's UID.
7. Timestamp spoofing: setting `updatedAt` to a client timestamp instead of `request.time`.
8. Oversized string poisoning in `portalConfig/public.branding.portalTitle` (> 200 chars) or `payment.customQrCodeUrl` (> 400000 chars).
9. `list` query scraping on `/portalConfig`.
10. Non-admin `get` or `list` on `/subscribedCenters` (PII protection).
11. Self-promotion create/update on `/admins/{uid}` setting `role: "admin"`.
12. Malicious 500-char document ID on `/subscribedCenters/{id}` (ID poisoning).
