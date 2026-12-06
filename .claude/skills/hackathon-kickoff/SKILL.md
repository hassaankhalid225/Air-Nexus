---
name: hackathon-kickoff
description: Runs the Air Webathon '26 day - from the theme (PDF or text, shared 8:45-9:00 AM) to a deployed, working, demo-ready web system in 3 hours. Use when the team provides the theme/problem statement, says "theme aa gaya" / "the theme is out", or asks to start the competition project. Never use to build anything before the theme exists.
argument-hint: "[path-to-theme.pdf or pasted theme text]"
---

# Air Webathon Kickoff — 3-hour Playbook

Context: build-from-scratch rule (create everything after 9:00 AM), public repo, scoring =
Working 30 · Design 25 · Deployment 20 · Live demo 15 · Originality 10. Read
`docs/playbook/lessons-learned.md` once before starting. Gates (🛑) need one quick team reply.

Input: `$ARGUMENTS`. If empty, look in `brief/` for the newest PDF; if none, ask for the theme.

## 0. Analyse (8:45–9:10, max 15 min)
- Read the whole theme (`pdfinfo`, `pdftotext -layout`). Extract verbatim: problem, users,
  required features, constraints, anything about judging.
- Apply `problem-solving` in compact form: root problem in one sentence, 2–3 concepts, score
  with the official weights above, pick one. Define **3–5 Must user stories** with acceptance
  criteria and 1 signature "wow" feature that is cheap to build.
- 🛑 **Gate A**: post a 10-line summary (problem, concept, Musts, wow, stack, product name) and
  ask only blocking questions. Default if no reply in ~3 min: proceed.

## 1. Scaffold + deploy skeleton (9:10–9:40) — never skip
Follow `docs/playbook/day-of-runbook.md` step by step:
- `create-next-app` into `./app` (Next.js App Router + TS + Tailwind) unless the theme mandates
  another stack. Read `app/AGENTS.md` and set `cacheComponents: false` for a personalised app.
- `git init`, author = team member, public GitHub repo created now, push `main`.
- Vercel import → Neon via Storage (prefix `DATABASE`) → env vars → deploy. Confirm the live URL
  loads. Save it to the portal immediately (submission can be updated later).
- Use the `deploy-vercel` skill.

## 2. Foundations (9:40–10:00)
Design tokens + fonts + app shell (from a 5-minute creative direction: 3 adjectives, one accent,
type pair — `premium-ui-ux`), DB schema + migration applied to Neon, seed script, auth (own
email+password: bcrypt + signed httpOnly cookie, no email confirmation; demo accounts per role).

## 3. Must slices (10:00–10:45)
One vertical slice at a time: schema → server action (auth → validate → authorize → write) →
UI with loading/empty/error/success → `npm run build` → commit → push → check live URL.
Parallelise only with clearly separated files (e.g. `backend-developer` on actions while
`frontend-developer` builds a page against agreed types). The main session commits.

## 4. Wow + landing (10:45–11:15)
The signature feature, a strong landing/hero (`landing-page`; `3d-web` only if it explains the
product and Musts are green — use a poster image so it paints instantly). Light mode default.

## 5. Freeze, QA, seed (11:15–11:40)
Feature freeze. Run `.claude/rules/reliability-ux.md` checklist and `testing-qa` quick pass on
the **live** URL: every button, every role, mobile width, empty states, double-click, bad input.
Seed realistic demo data on Neon. Fix only what judges will see.

## 6. Submit + demo prep (11:40–12:00)
- **11:45: save the portal submission** (team, 4 members, public repo, live link).
- README: what it is, features, stack, live link, demo accounts, team. No AI attribution lines.
- `demo-presentation`: 5–7 min live script (no slides), roles of each speaker, Q&A answers.
- After 12:00 nothing else needs pushing; use the 15–20 min prep to rehearse.

Report progress honestly at each phase: done / verified / broken / next, with the clock time.
