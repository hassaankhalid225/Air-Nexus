# Scope, Activation & Competition Compliance (highest priority)

## Before the theme is released (before 8:45 AM on 6 Dec)
- Toolkit work only: skills, rules, agents, docs, templates, scripts that validate the toolkit.
- Forbidden: any app code, components, starter templates, design files or scaffolding for the
  competition — rule book §5 prohibits anything "generated earlier by an AI tool".

## On the day
1. Read the whole theme (PDF: `pdfinfo` + `pdftotext -layout`; scanned → Read tool with `pages`).
2. Quote requirements verbatim into `app/docs/01-problem-analysis.md`. Separate stated
   requirements from assumptions.
3. Ask the team only about ambiguities that change scope; otherwise choose a sensible default and
   log it — time is 3 hours.
4. The app is created **after 9:00 AM** in `./app/` as a **new public GitHub repo**, from an
   official scaffold command (`create-next-app` etc.). Nothing is copied from earlier projects —
   not Campus Connect, not snippets saved elsewhere. Write fresh code each time; knowledge in this
   toolkit (patterns, pitfalls, checklists) may guide it.
5. Every feature traces to the theme, a user pain point, or a scoring category.

## Always
- If the theme mandates a technology, dataset or format, it overrides toolkit defaults.
- Be ready to explain any code: prefer simple, readable code the team understands.
