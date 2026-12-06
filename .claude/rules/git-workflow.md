# Git Workflow (competition repo in ./app)

- Repo created **after 9:00 AM**, **public**, default branch **`main`**. Only `main` exists —
  no feature branches, no PRs, nothing to clean up later.
- Before the first commit, set the author to a team member (never an AI identity):
  `git config user.name "Hassaan Khalid"` and the member's GitHub email / noreply email.
- **No AI attribution** anywhere: no `Co-Authored-By: Claude…`, no `Claude-Session:` trailers, no
  "Generated with" lines in commits, PRs, code comments or README. (Team's standing instruction.)
- Commit + push after every working slice: `feat(x): …`, `fix(x): …`, `style(x): …`.
  Vercel deploys each push to production from `main` — so never push a broken build; run
  `npm run build` (or at least `npx tsc --noEmit && npx eslint src`) before pushing.
- Never rewrite history or force-push during the event.
- Never commit `.env*` (only `.env.example`), build output, `node_modules`, or the theme PDF if
  organisers mark it confidential.
- Only one Claude session pushes to the repo at a time (parallel agents edit files; the main
  session commits). Two sessions pushing caused merge surprises last time.
