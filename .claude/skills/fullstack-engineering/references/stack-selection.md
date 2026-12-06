# Stack Selection Guide

Pick by the brief's needs, not habit. Confirm current stable versions at kickoff
(`npm view <pkg> version`) and follow each framework's official getting-started docs.

## Decision table

| Situation | Recommended stack |
|---|---|
| Web app with auth, DB, dashboards (most management systems) | **Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Supabase (Postgres/Auth/Storage)** with Drizzle or supabase-js |
| Heavy client interactivity / 3D-first experience, light backend | **Vite + React + TS** + R3F, backend via Supabase or a small Hono/Express API |
| Data science / ML / Python-mandated / heavy data processing | **FastAPI + Pydantic + SQLAlchemy/SQLModel + Postgres**, frontend Next.js or Vite React |
| Mandated stack in brief (PHP/Laravel, Django, Java, .NET, mobile) | Use it. Apply the same architecture principles and rules. |
| Mobile app required | Expo (React Native) + Supabase; or responsive PWA if "mobile-friendly" is enough |
| Real-time collaboration (chat, live board) | Supabase Realtime or Liveblocks; Socket.IO only with a custom server |
| Offline-only / single machine demo | Vite React + SQLite (better-sqlite3) or IndexedDB (Dexie) |

## Default preset (proven in our last competition — fast, free, explainable)
- Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4 (`@theme` tokens)
- Postgres on **Neon via Vercel Storage**, **Drizzle ORM** + `postgres` driver, migrations in git
- **Own auth**: email + password with `bcryptjs`, session = `jose`-signed JWT in an httpOnly
  cookie, role re-read from DB on each request. No email confirmation (no email quota, judges
  must sign up instantly). Add Google OAuth via Supabase only if the theme rewards it.
- Zod v4 for every form/action; `lucide-react` icons; `geist` fonts
- 3D only if justified: `three` + `@react-three/fiber` + `@react-three/drei` (lazy-loaded)
- Deploy: Vercel (production tracks `main`)
Read `nextjs16-gotchas.md` before writing code.

## Scaffolding commands (run only after the brief is analysed and stack approved)
```bash
npx create-next-app@latest app --ts --tailwind --eslint --app --src-dir --import-alias "@/*"
npx shadcn@latest init
npm create vite@latest app -- --template react-ts
```
Commit immediately after scaffolding, before customising.

## Environment variables
- Keep a complete `.env.example` with comments. Validate env at startup with Zod
  (`src/env.ts`) so missing keys fail loudly.

## Deployment & demo safety
- Deploy early (first slice) to catch environment issues before the deadline.
- Venue Wi-Fi is unreliable: verify the app can run locally against a local or cloud DB, and
  record a backup demo video.
- Seed demo accounts for each role; put credentials in the README (demo-only accounts).
