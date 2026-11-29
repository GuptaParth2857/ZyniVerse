# Supabase egress guard

## What happened

The active project `buqfwadeirrfgipdshzm` hit `Egress 10.019 / 5 GB (200%)`.
Supabase therefore restricted Auth / Storage / Realtime with:

```txt
Service for this project is restricted due to the following violations:
exceed_egress_quota. The project owner must upgrade their plan or remove spend caps.
```

The database itself still answers `SELECT 1` through the pooler. The project was
not deleted. Unrestricting still requires the project owner to upgrade the plan or
remove the spend cap in the Supabase dashboard; that cannot be done from code.
Recovery can take up to one hour after the dashboard change.

## What the app now does to keep egress low

1. **Supabase image fields are proxied.** `src/lib/prisma.ts` rewrites image-like
   fields (`avatar`, `banner`, `image`, `thumbnail`, `poster`, `cover`, `icon`)
   that point at Supabase Storage into local `/api/img?...&w=640` URLs. The
   route resizes and re-encodes to WebP, returns immutable cache headers, and
   its in-process cache avoids a second upstream read. Video fields are
   deliberately excluded so `<video src>` keeps working.
2. **Failed proxy reads never fall back to the original.** `src/app/api/img/route.ts`
   returns `403` for disallowed hosts and `502` when the upstream fetch fails.
   Redirecting back to Supabase would silently undo the cap protection during a
   transient error or rate limit.
3. **The service worker caches the proxies.** `IMAGE_PROXY_PATHS` in
   `src/lib/offline-policy.ts` classifies `/api/img` and `/api/avatar` as
   cache-first image requests. Repeat views do not re-download the bytes.
   Private APIs such as `/api/watchlist` remain passthrough/uncached.
   `public/sw.js` is generated with `npm run build:sw` and bumped to `v9`.
4. **New uploads are immutable.** Every Supabase Storage upload path uses
   `cacheControl: "max-age=31536000, immutable"` instead of a bare `31536000`.
   Browser/CDN revalidation no longer re-fetches unchanged objects.
5. **R2 is preferred, not bypassed.** `/api/upload` already uses R2 first.
   `ClubReels` now honours the presign mode: when R2 is configured it PUTs
   directly to the signed R2 URL instead of calling Supabase Storage. When R2
   is not configured the existing Supabase path still works.
6. **No stale retired-project asset.** `src/lib/curator.ts` no longer loads an
   avatar from `qpcafkrtnlokzshrmsnf`; it uses the local brand mark.

## What still needs the owner

- Fill in `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
  `R2_BUCKET`, and `R2_PUBLIC_BASE` in the deployment env. With those set, new
  uploads and reel videos go to R2 automatically. Without them, Supabase remains
  the fallback and the cap can still be reached by heavy media.
- Upgrade the Supabase plan or remove the spend cap for `buqfwadeirrfgipdshzm`,
  then wait up to one hour and re-check `/auth/v1/health` with the anon key.
- Existing objects already in Supabase Storage are not moved by these code
  changes. To migrate old media, run the existing `scripts/copy-storage.mjs` /
  `scripts/restore-media.mjs` flows deliberately after R2 is configured.

## Tests

`src/__tests__/supabase-egress.test.ts` guards the proxy rewrite, no-redirect
fallback, SW classification and generated worker version, immutable upload
headers, retired avatar removal, and R2-first reel upload.
