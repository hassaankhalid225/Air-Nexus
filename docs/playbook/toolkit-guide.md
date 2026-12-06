# Toolkit Guide — How to Use This Environment

## How Claude Code loads this toolkit

| Mechanism | Location | When it is used |
|---|---|---|
| Project memory | `CLAUDE.md` | Loaded into every session automatically |
| Rules | `.claude/rules/*.md` | Loaded as project memory. Files with a `paths:` frontmatter (`frontend.md`, `backend-and-database.md`) only apply when Claude works on matching files |
| Skills | `.claude/skills/<name>/SKILL.md` | Claude sees each skill's `description` and loads the full skill automatically when a task matches. You can also invoke one directly: `/hackathon-kickoff brief/challenge.pdf`, `/premium-ui-ux`, etc. Supporting files in `references/` are read on demand |
| Agents | `.claude/agents/<name>.md` | Claude delegates to a subagent when a task matches its description, or when you ask: "Use the problem-analyst agent to analyse the brief". Each runs in its own context and returns a summary. Manage with `/agents` |
| Settings | `.claude/settings.json` | Shared permissions (safe commands allowed; secret files read-denied). Personal overrides go in `.claude/settings.local.json` (gitignored) |

Verify the structure any time: `node scripts/verify-toolkit.mjs`.
Check what loaded in a session: `/memory` (memory + rules), `/agents` (subagents), and ask Claude
"which skills are available?" (it lists every skill name and description it can see).

## Day-of workflow
See `day-of-runbook.md` (step-by-step with commands) and `time-strategy.md` (clock targets).
Short version: open Claude Code in this toolkit folder → `/hackathon-kickoff brief/theme.pdf` →
Gate A (pick a concept) → scaffold `./app` after 9:00 → public repo → deploy by 9:40 → build Musts →
freeze 11:15 → submit 11:45 → live demo.

## Useful prompts
- "Analyse the brief with the problem-analyst agent, then give me the top 3 concepts."
- "Run the competition-strategist on our current build and list the top 3 one-hour improvements."
- "Use the creative-director agent to review screenshots of the dashboard at 390 and 1440."
- "qa-tester: run the regression pass from the testing-qa skill and report results."
- "Prepare the 5-minute demo script and Q&A answers using the demo-presentation skill."

## Extending the toolkit
- New skill: `.claude/skills/<kebab-name>/SKILL.md` with `name` (matching the folder) and a
  specific `description` saying *what* and *when*. Keep SKILL.md focused; move detail to
  `references/`.
- New agent: `.claude/agents/<name>.md` with `name`, `description`, optional `tools`, `model`.
- New rule: `.claude/rules/<topic>.md`; add `paths:` frontmatter to scope it to file globs.
- Run `node scripts/verify-toolkit.mjs` after changes.
