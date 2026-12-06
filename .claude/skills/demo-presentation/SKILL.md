---
name: demo-presentation
description: Prepares the Air Webathon live demo (5-7 minutes, running system only, no slides) - hook, one story across roles, wow moment, spoken architecture, close, speaker split, judge Q&A answers and a backup plan. Use after submission when preparing or rehearsing the demo, or when writing the README for judges.
---

# Air Webathon Live Demo (5–7 min, NO slides)

Rule book: each team demos its **running system** for 5–7 minutes, no slides, then answers
questions. Live demo = 15 points; it also shows judges the 30 "working features" points. Prepare
in the 15–20 minutes after submissions close. Fill `app/docs/14-presentation-plan.md`.

## Shape (6 minutes)
| Time | Beat |
|---|---|
| 0:00–0:30 | Hook: one real user and their pain, in one sentence. Product name + one-line promise, on the live landing page |
| 0:30–4:30 | Live walkthrough of ONE story across roles (e.g. user does X → admin sees/approves → user notified). Show the wow feature by minute 3 |
| 4:30–5:30 | "How it's built" spoken over the app: stack, DB, auth/roles, deployed on Vercel, data is real |
| 5:30–6:00 | Close: impact + memorable line; point at the live URL |

## Rules
- Open everything beforehand: live URL, a tab per demo account already signed in, zoom ~110%.
- Narrate outcomes, not clicks. Never type long text live — prefilled or pasted.
- Show it is real: create something, refresh, it persists; role restrictions actually block.
- Backup: local `npm run dev` on the laptop with the Neon URL, and screenshots in case Wi-Fi dies.
- Every member speaks a part and can explain their code (judges ask).

## Likely questions (prepare 2-sentence answers)
How is data stored? How do roles/permissions work (server-side)? What did AI tools do vs you?
What was hardest? What would you add next? Why this design? How does it scale?

