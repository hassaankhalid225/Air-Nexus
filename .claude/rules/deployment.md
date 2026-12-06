# Deployment Rules (Vercel + Neon) — learned the hard way

- Deploy a skeleton in the first 40 minutes; never leave deployment to the end.
- Vercel project → **Settings → Environments → Production → Branch Tracking = `main`** and
  auto-assign the production domain, so every push goes live. (Last time pushes did not reach
  the live domain until each deployment was promoted by hand.)
- Database via **Vercel → Storage → Neon**: set the env **prefix to `DATABASE`** so the variable is
  `DATABASE_URL`; do not tick "create database branch". Still read the URL defensively
  (`DATABASE_URL ?? POSTGRES_URL ?? STORAGE_URL`).
- Add every env var before the first deploy (e.g. `SESSION_SECRET`, 32+ random chars). Changing
  env vars requires a redeploy.
- **Migrate the live DB before pushing code that needs the new schema.** Code-first pushes caused
  500s on every page last time. Order: generate migration → apply to Neon → push code.
- Campus/venue networks may block Postgres port 5432: keep an HTTPS migration/seed path
  (`@neondatabase/serverless` + `drizzle-orm/neon-http`) ready to write on the day.
- Migrations: use `lock_timeout`; never leave a migrator hanging (a stuck query blocked DDL).
- After every deploy: open the live URL, sign in with a demo account, run the demo path.
- Request body limit on Vercel ≈ 4.5 MB → cap uploads at 3 MB and say so in the UI.
