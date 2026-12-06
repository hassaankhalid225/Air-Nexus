---
name: deploy-vercel
description: Deploys the competition app to Vercel with a Neon Postgres database - project import, Storage/Neon setup with the right env prefix, env vars, production branch tracking, migrations and seeding (including over HTTPS when port 5432 is blocked), verifying the live site, and fixing common deploy failures (500 on every page, missing env vars, stale production, OAuth redirect to localhost). Use for the first skeleton deploy, every schema change, and any "website chal nahi rahi" report.
---

# Deploy to Vercel + Neon (20 points — do it early)

## First deploy (target: by 9:40)
1. Push `main` to the public GitHub repo.
2. vercel.com → **Add New → Project** → import the repo → Framework auto = Next.js → Deploy.
3. Project → **Storage → Create Database → Neon** → connect to the project:
   - Environments: Production + Preview · **Custom prefix: `DATABASE`** (→ `DATABASE_URL`)
   - Do **not** tick "create database branch" · Sensitive: off (we need to copy the URL)
4. **Settings → Environment Variables**: `SESSION_SECRET` (32+ random chars) and any others in
   `.env.example`. Then **Redeploy** (env changes need a new build).
5. **Settings → Environments → Production → Branch Tracking = `main`**; enable auto-assign of the
   production domain. Every push to `main` must reach `<project>.vercel.app` without manual
   "Promote to Production".
6. Open the live URL in a fresh incognito window. Save it on the competition portal.

## Code-side requirements
- Read the DB URL defensively: `DATABASE_URL ?? POSTGRES_URL ?? STORAGE_URL`.
- postgres.js with `prepare: false` (pooled Neon URL). Keep one client per process.
- Validate required env at startup with a clear error message.
- Server action body limit: set `experimental.serverActions.bodySizeLimit` if uploading; Vercel
  caps requests at ~4.5 MB → uploads ≤ 3 MB.

## Schema changes (order matters)
1. `drizzle-kit generate` → new SQL in `drizzle/`.
2. Apply to **Neon first** (`npm run db:migrate` with the Neon URL; if 5432 is blocked, apply over
   HTTPS with `@neondatabase/serverless` + `drizzle-orm/neon-http` migrator, written fresh on the
   day). Use `set local lock_timeout = '10s'`.
3. Then push the code. Pushing code first = 500 on every page.

## Seeding
Idempotent seed script with realistic fictional data and one demo account per role
(password shown on the login page for judges). Re-run on Neon before the demo.

## Troubleshooting
| Symptom | Cause → fix |
|---|---|
| 500 on every page, log says no DATABASE_URL | env prefix wrong / added after deploy → fix name, redeploy |
| 500 after a push, "relation/column does not exist" | migration not applied to Neon → apply, no redeploy needed |
| Live site shows old version | production not tracking `main` / deployment not promoted → set Branch Tracking, promote latest |
| Migration hangs | another connection holds a lock → lock_timeout, apply the non-conflicting statement first |
| OAuth returns to `localhost` | provider Site URL / redirect allow-list not set to the live domain |
| Login works locally, not live | `SESSION_SECRET` missing in Production env |

Always verify on the live URL after each deploy and say exactly what was checked.
