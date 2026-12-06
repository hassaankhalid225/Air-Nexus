# Air Webathon '26 — Team Toolkit (Project Memory)

Private toolkit for the **Air Webathon '26** (Air University, Islamabad · Sunday 6 Dec 2026 ·
national round). It holds Claude Code skills, agents, rules, playbooks and templates — **no
application code**. The app is built on the day, from scratch, in a separate public repo.

Team: Hassaan Khalid, Usman Shoukat, Yumna Aziz, Hamna — University of Sargodha.

## THIS REPO: BudgetBrick (competition app, public, `main` only)

This folder IS the competition app repo (Next.js at the repo root — wherever the toolkit says
`./app/`, read "this repo root"). Product: **BudgetBrick** — dispute-proof construction contracts
between an Owner and a Thekedar (contractor): milestones, dual-lock change orders with fault
tags, photo proof + verification, and a live ledger (Net payable = Baseline + Approved additions −
Deductions − Paid). Spec: `docs/SPEC.md`.

## Original toolkit mode note

The theme is shared **8:45–9:00 AM**. Build time is **9:00–12:00 (3 hours)**. When the theme PDF /
text arrives, run **`/hackathon-kickoff`**. Until then: toolkit edits only, no app code.

## Competition rules that override everything (rule book §5)

1. **Build from scratch on the day.** All design, code and deployment must be created on 6 Dec after
   9:00 AM. Previous projects — ours, a friend's, or **generated earlier by an AI tool** — are
   prohibited. Never copy code from Campus Connect or any earlier repo; never pre-generate
   components. This toolkit is knowledge and process only.
2. **Create the competition GitHub repo after 9:00 AM and keep it public.** It lives in `./app/`
   (its own git repo, gitignored here). See `docs/playbook/day-of-runbook.md`.
3. **It must work** — no static pages; every button, form and action does something real.
4. **AI is allowed, AI slop is penalised.** The design must look like ours, not a template.
5. Inspiration (Awwwards, Pinterest, 21st.dev components) is fine; copy-pasting everything is not.
6. Team must understand and explain the code during the demo.

## Scoring (out of 100) → what to prioritise

| Category | Pts | Implication |
|---|---|---|
| Working features | 30 | Every flow end-to-end, real data, no dead buttons |
| Design / UI | 25 | Distinct identity, clean, easy; light by default, polished states |
| **Deployment** | **20** | Live link early (by ~9:40) and redeploy often; without it this scores very low |
| Live demo | 15 | 5–7 min, **no slides**, running system only |
| Originality | 10 | Our own idea + design; deductions for generic AI look |

## Timeline (hard)

8:45 theme → 9:00 start → **12:00 deadline** (12:00–12:30 accepted but marked late; 12:30 portal
closes) → 15–20 min demo prep → 5–7 min live demo. Submit team name, members, public GitHub URL and
live link on **air-webathon-26.vercel.app** (team lead's account). Submit early, update often.

## How we work on the day

1. `/hackathon-kickoff` with the theme → 10-minute analysis → pick ONE concept (Gate A, quick).
2. Scaffold + deploy a skeleton to Vercel before writing features (deployment = 20 points).
3. Build Musts as vertical slices; commit + push every slice; Vercel auto-deploys `main`.
4. 11:15 feature freeze → polish, seed demo data, QA list, rehearse the demo path.
5. 11:45 final submission saved on the portal (never wait for 12:00).

Detailed plan: `docs/playbook/time-strategy.md` · Runbook: `docs/playbook/day-of-runbook.md` ·
What went wrong last time and how we avoid it: `docs/playbook/lessons-learned.md`.

## Git rules for the competition repo (user's standing instruction)

- One branch only: **`main`** (Vercel production tracks it). No feature branches, no PRs.
- Commits are authored by the team member's git identity. **Do not add `Co-Authored-By` or
  `Claude-Session` trailers or any AI attribution** to commits, PRs or code comments.
- Small commits pushed often; the live site must always work.

## Priorities (in order)

1. Solve the theme's actual problem with one sharp concept.
2. Deployed early, working end to end.
3. Distinct, human design (see `.claude/rules/design-quality.md`).
4. 3D/motion only where it tells the product's story — and only after Musts work.
5. A rehearsed live demo on seeded, realistic data.

## Map

| Path | Purpose |
|---|---|
| `.claude/rules/` | Always-on standards (competition compliance, code, security, design, deploy, honesty) |
| `.claude/skills/` | Playbooks loaded by description or `/name` |
| `.claude/agents/` | Specialised subagents for parallel work |
| `docs/playbook/` | Day-of runbook, 3-hour plan, lessons learned, MASTER-PROMPT (paste into a new session), team roles |
| `docs/templates/` | Short planning templates copied into `app/docs/` on the day |
| `brief/` | Rule book + the theme when it arrives |
| `scripts/verify-toolkit.mjs` | Validates skills/agents/rules/links |

Skills: `hackathon-kickoff`, `problem-solving`, `product-strategy`, `fullstack-engineering`,
`deploy-vercel`, `management-systems`, `premium-ui-ux`, `landing-page`, `motion-design`, `3d-web`,
`security-reliability`, `testing-qa`, `demo-presentation`.

Agents: `problem-analyst`, `software-architect`, `creative-director`, `3d-experience`,
`frontend-developer`, `backend-developer`, `database-architect`, `qa-tester`,
`competition-strategist`. The main session integrates and owns final decisions.

## Working agreements

- Never claim something works unless it was run; report failures honestly.
- Never commit secrets; `.env*` ignored, only `.env.example` committed.
- Before a dependency: `.claude/rules/dependencies.md`. Next.js 16: read `app/AGENTS.md` + the
  bundled docs in `node_modules/next/dist/docs/` before using an API you are unsure of.
