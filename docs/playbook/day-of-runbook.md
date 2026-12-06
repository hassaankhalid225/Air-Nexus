# Day-of Runbook — Air Webathon '26 (Sunday 6 Dec, C Block, Air University E-9)

## Night before / 8:00 AM (setup only — no project code)
- [ ] Laptop + charger; phone hotspot as Wi-Fi backup.
- [ ] Logged in: GitHub (team lead), Vercel (connected to GitHub), Claude Code, competition portal
      **air-webathon-26.vercel.app** (lead's account).
- [ ] Node LTS + Git installed; `node -v`, `git --version` work. Chrome ready for testing.
- [ ] This toolkit cloned and up to date: `git pull` in the toolkit folder.
- [ ] Reach C Block by **8:45**.

## 8:45–9:00 — theme arrives
1. Save the theme PDF to `brief/theme.pdf` (or paste the text).
2. Open Claude Code **in this toolkit folder** and run: `/hackathon-kickoff brief/theme.pdf`
   (tell it the exact time). Read the analysis, answer Gate A quickly.

## 9:00 — create the project (allowed from 9:00 only)
```bash
# in the toolkit folder (app/ is gitignored here, so it becomes its own repo)
npx create-next-app@latest app --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
cd app
git config user.name  "Hassaan Khalid"
git config user.email "<your GitHub email or noreply address>"
git add -A && git commit -m "chore: scaffold"
```
- GitHub → New repository → name it after the product → **Public** → no README → create.
- `git branch -M main && git remote add origin <url> && git push -u origin main`
- Claude keeps running from the toolkit folder and edits `app/` (rules + skills stay loaded).

## 9:15–9:40 — first deploy (do not skip)
Use the `deploy-vercel` skill: Vercel import → Storage → Neon (prefix `DATABASE`) → env vars →
Branch Tracking = main → deploy → open live URL → **save GitHub + live link on the portal now**.

## 9:40–11:15 — build
Musts as vertical slices; after each: build check → commit → push → check live URL.
Schema change? Migrate Neon **before** pushing the code.

## 11:15 — feature freeze → QA on live URL (`testing-qa` list) → seed demo data on Neon

## 11:45 — final portal save
Team name · 4 members (Hassaan Khalid, Usman Shoukat, Yumna Aziz, Hamna) · public repo URL · live
link. Confirm the repo is **public** (open it in an incognito window).

## 12:00 deadline · 12:30 portal closes · demo prep 15–20 min · 5–7 min live demo, no slides
