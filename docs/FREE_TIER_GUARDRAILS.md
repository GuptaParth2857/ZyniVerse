# Free-tier guardrails (Supabase + Vercel)

Goal: make repeat traffic as cheap as possible on the current free/Hobby plans.
This is a risk-reduction layer, **not a guarantee** that a quota can never be
exceeded. A traffic spike, a crawler, or an owner-side plan/spend-cap setting can
still hit a limit.

## Included allowances (checked Nov 2026)

| Provider | Resource | Free/Hobby allowance |
| --- | --- | --- |
| Supabase | Uncached egress | 5 GB per billing cycle, per organization |
| Supabase | Cached egress (Storage CDN) | 5 GB per billing cycle, per organization |
| Vercel | Fast Data Transfer | 100 GB / month |
| Vercel | CDN Requests | 1,000,000 / month |
| Vercel | Function Invocations | 1,000,000 / month |
| Vercel | Fast Origin Transfer | 10 GB / month |
| Vercel | Fluid Active CPU | 4 CPU-hours / month |

Supabase quotas are **organization-wide**; a busy project can restrict every
project in the same organization. Vercel Hobby is paused when included usage is
exceeded, and Hobby is intended for non-commercial use (AdSense is commercial).

## Local guardrails in this repo

- **CDN-first public GETs:** public read-only API responses carry
  `public, s-maxage=604800, stale-while-revalidate=2592000`, so repeat requests
  are answered by the CDN and never start a Node function.
- **Newly covered:** `/api/push/key` and `/api/stripe/config` now use the same
  shared cache helper instead of being uncached function calls.
- **Daily puzzles:** `/api/games/guess-ost`, `guess-plot`, and `silhouette` use a
  5-minute `s-maxage` instead of the generic week, so rotation stays honest
  while repeat hits stay at the edge.
- **Service worker v10:** page/RSC responses are reused for 1 hour, Supabase
  image proxies are cache-first, and the public catalogue/search APIs are reused
  for 5 minutes with background refresh. Repeat views make zero CDN requests.
- **Private data stays private:** watchlist, notifications, messages, account,
  admin, auth, upload, mobile, and stateful game routes are explicitly excluded
  from the worker cache.
- **No ISR writes:** high-cardinality pages render dynamically and are cached at
  the CDN, avoiding the previous data-cache write overage.
- **Media off Vercel/Supabase:** release APKs redirect to GitHub Releases,
  uploads are immutable, reels upload to R2 first, and Supabase images go through
  `/api/img` with no redirect-to-origin fallback.

## Owner-side actions still required

1. Restore the restricted Supabase project by upgrading the plan or removing the
   spend cap, then allow up to an hour for the restriction to clear.
2. Watch Supabase **Egress** and Vercel **Usage** dashboards and set alerts.
3. Add R2 credentials to `.env` if strict R2-only uploads are desired (the values
   are currently empty; no secret is stored in this doc).
4. Deploy these local changes before expecting live usage to drop.

No deploy, dashboard, firewall, GitHub setting, or protection change was made by
this work.
