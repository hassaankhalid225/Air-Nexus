# BudgetBrick — Live Demo Script (6:30 target, 7:00 hard stop)

No slides. Live URL only: **https://air-nexus.vercel.app**

## Setup (T−15 min, Hamna owns this checklist)

1. **Reseed the live DB** so every number below is exact: `npx tsx scripts/seed.ts` (uses `.env.local` → Neon prod). Do it once; never mid-demo.
2. One laptop on the projector, browser zoom 125%, notifications off, light mode.
   - **Left window (normal Chrome):** signed in as **Owner — Ayesha Raza**.
   - **Right window (Incognito):** signed in as **Contractor — Rashid Builders**.
   - Both on Raza House → Overview. Click every tab once in both windows (warms Vercel + Neon).
3. Put `plaster-fixed.jpg` (real JPG, under 2 MB) on the desktop for the proof re-upload.
4. Backup laptop on Hamna's phone hotspot, same two windows already signed in.
5. Say "refresh" out loud when switching windows — the other party's screen updates on reload, not by push. Never call it real-time.

## Roles

| Person | Job during the demo |
|---|---|
| **Hassaan** | Narrator: hook, the "why" at each beat, close. Leads Q&A. |
| **Usman** | Drives the keyboard/mouse (both windows). Speaks only for the code answers. |
| **Yumna** | Voices the contractor ("I'm Rashid, I'm pricing the grill…") when the right window is active. Answers backend/security questions. |
| **Hamna** | Timekeeper (holds up fingers at 2:00 / 4:00 / 6:00), fallback owner, answers design questions. |

## Seed numbers judges see at the start (Owner, Raza House)

| Baseline | + Approved additions | − Deductions | − Paid (confirmed) | **Net payable** |
|---|---|---|---|---|
| Rs 4,200,000 | Rs 83,000 | Rs 0 | Rs 2,500,000 | **Rs 1,783,000** |

Under it: "Rs 500,000 paid, awaiting contractor's confirmation". Contract total Rs 4,283,000.
(Additions = CO-1 kitchen wall +48,000 + CO-2 rock +35,000; CO-3 contractor error = Rs 0.)

---

## Script

### 0:00–0:20 — Hook (Hassaan, no clicks; landing page on screen)

> "DHA Islamabad. Ayesha asks her contractor to move the kitchen wall two feet. He says *'Ho jaye ga, baji.'* No price, no paper. At the final bill there are lakhs of 'extras'. She says the wall was his mistake; he says it was her idea. **The wall moved — who pays?** Today that's settled by a diary, a WhatsApp voice note and a fight. BudgetBrick settles it *before* the brick is laid."

### 0:20–0:45 — Landing → Projects (Usman drives Left)

- Scroll the landing once (hero "Who pays?", how it works, fault tags). Don't stop.
- Switch to Left window → **Projects**. Say: "Ayesha's site: contract total **Rs 4,283,000**, net payable **Rs 1,783,000**, badge *Needs you*."
- Click **Raza House**.

### 0:45–1:20 — Overview: the signed baseline (Hassaan)

- Point at the ledger strip: "One line, one formula: baseline plus approved changes minus deductions minus *confirmed* payments."
- Point at the lock line: "Baseline signed — changes only through change orders." Both parties signed; nobody can edit the milestones after that.
- Point at milestone 3 *Plaster, electrical & plumbing*: **"Owner overdue — waiting 54h (limit 48h)"** (number grows if reseeded earlier). "The rules protect the contractor too — the owner can't sit on proof forever."

### 1:20–1:45 — Deduction: CO-4 (Left)

- Tab **Change orders** (badge **1**). CO-4 *Drop tiles in servant quarter bathroom*, −Rs 22,000, "Waiting for owner".
- Sentence on screen: "Approving takes **Rs 22,000** off your bill." Click **Approve & unlock work**.
- Sidebar "Effect on the bill": Approved deductions **−Rs 22,000**, Contract total **Rs 4,283,000 → Rs 4,261,000**.

### 1:45–3:00 — WOW: the dual lock on CO-5 (both windows)

- Left: CO-5 *Add steel grill on front balcony* — **"Not priced" · "Work locked"**. Hassaan: "Ayesha asked for it. Nothing gets built until it has a price *and* her yes."
- Switch to **Right (contractor)**, refresh → Raza House → **Change orders** (badge **1**).
  Yumna: "I'm Rashid. Twelve feet of square bar, painted — eighteen thousand, two days."
  Type Price **18000**, Extra days **2** → **Send quote**. CO-5 becomes "Waiting for owner".
- Switch to **Left**, **refresh**. Changes badge is back to **1**. CO-5 shows **+Rs 18,000 · +2 days**, "Approving adds **Rs 18,000** to your bill, plus 2 days on the schedule."
- Click **Approve & unlock work** → lock icon flips to **Work unlocked**.
- Sidebar: Approved additions **Rs 83,000 → Rs 101,000**, Contract total **Rs 4,261,000 → Rs 4,279,000**.
- Click **Overview**: Net payable **Rs 1,783,000 → Rs 1,779,000** (−22,000 + 18,000).
  Hassaan: "Two signatures on every rupee that moves. That's the whole argument, prevented."

### 3:00–3:30 — Contractor error at Rs 0 (Left)

- **Change orders** → right panel *Raise a change*:
  What changes: `Bathroom door 3 inches narrower than drawing` · Details: `Door frame fixed at 2'9" instead of 3' as per drawing v2.` · Who caused it: **Contractor error**.
- Point at the red hint before submitting: "Logged at Rs 0 — the contractor fixes it at their own cost." No price field exists.
- **Raise change order** → **CO-6**, shows **Rs 0**. Optional one click: **Approve & unlock work** — Contract total stays **Rs 4,279,000**.
  Hassaan: "The category decides who pays — and the server enforces it, not the form."

### 3:30–4:30 — Proof: revision, re-upload, verify (both windows)

- Left → **Overview** → milestone 3, sample photo + contractor's note.
- Click **Request revision** with the reason empty → inline error **"Tell the contractor what to fix (a reason is required)."**
- Type `Plaster cracked near the stair window` → **Request revision**. Badge turns red: **Revision requested**.
- Right (contractor) refresh → red note "Owner asked to fix: …" and the **Submit proof of work** form.
  Attach `plaster-fixed.jpg`, note `Crack cut and re-plastered, cured 2 days` → **Send to owner for checking**.
- Left refresh → new photo → **Verify — work is correct** → **Verified**.
  (If short on time: skip the re-upload; just show the revision note in the contractor window and move on.)

### 4:30–5:10 — Payment confirmation (Right → Left)

- Right (contractor) → **Payments** (badge **1**). Rs 500,000 · Cash · Voucher #12 · *Awaiting confirmation*.
  Yumna: "Ayesha says she paid cash on site. It doesn't count until I say I got it."
- **Confirm received** → browser confirm "Confirm you received Rs 500,000? This cannot be undone." → OK.
- Left → **Payments**, refresh: Paid (confirmed) **Rs 2,500,000 → Rs 3,000,000**, Net payable **Rs 1,779,000 → Rs 1,279,000**; the yellow "awaiting confirmation" bar is gone.

### 5:10–5:40 — Audit trail (Left)

- Tab **Audit trail**. Top entries, newest first — read three aloud: *Confirmed payment received Rs 500,000*, *Approved change CO-5 · +Rs 18,000 added to the bill*, *Quoted change CO-5 · +Rs 18,000 · +2 days*.
- Point at the device line (**Chrome · Windows**) and the lock banner: "Append-only — no edit, no delete, not even for us."

### 5:40–6:10 — Printable settlement (Left)

- Tab **Settlement** → scroll to totals: Baseline **Rs 4,200,000**, + additions **Rs 101,000**, − deductions **Rs 22,000**, = Contract total **Rs 4,279,000**, − paid **Rs 3,000,000**, **Net payable Rs 1,279,000**. Unapproved items say "not counted".
- Click **Print** → show the print preview (signature lines for owner and contractor) → Cancel.
  Hassaan: "This is the paper they sign at handover. No argument left to have."

### 6:10–6:25 — Dark mode (only if Hamna signals time)

- Header toggle → dark → back to light. One sentence: "Light by default, remembered per device."

### 6:25–6:40 — Close (Hassaan)

> "Every change priced before it's built, every payment confirmed by the person who received it, every step on a record nobody can rewrite. BudgetBrick — so the wall can move without the friendship breaking. Live at air-nexus.vercel.app, code public on GitHub."

**Cut order if running long:** dark mode → contractor-error approval click → proof re-upload → landing scroll.
**Spare beat if running short:** Right window → *Ahmed Corner Shop* (*Awaiting signatures*, owner signed) → **Sign baseline (Rs 1,500,000)** → "Both parties signed — work is unlocked."

---

## Numbers cheat-sheet (Hamna holds this)

| After step | Additions | Deductions | Contract total | Paid (confirmed) | Net payable |
|---|---|---|---|---|---|
| Start (seed) | 83,000 | 0 | 4,283,000 | 2,500,000 | **1,783,000** |
| CO-4 approved | 83,000 | 22,000 | 4,261,000 | 2,500,000 | **1,761,000** |
| CO-5 quoted 18,000 + approved | 101,000 | 22,000 | 4,279,000 | 2,500,000 | **1,779,000** |
| CO-6 contractor error (Rs 0) | 101,000 | 22,000 | 4,279,000 | 2,500,000 | **1,779,000** |
| Milestone 3 verified | — no ledger change; Projects card shows 3 of 4 verified — |||||
| Rs 500,000 confirmed | 101,000 | 22,000 | 4,279,000 | 3,000,000 | **1,279,000** |

If the contractor types a different quote, recompute: Net payable = 1,761,000 + quote − 500,000.

## Fallback plan

- **Action spinner > 5 s:** don't click again (buttons lock while pending — say so: "button locks so nobody double-approves"). Narrate the rule; wait up to 10 s.
- **Venue Wi-Fi slow/dead:** switch the projector to the backup laptop on the phone hotspot — same windows already signed in. Continue from the same beat.
- **Neon slow (cold start):** the tabs warmed at T−15 should be fast; if a page hangs, go to the next beat on an already-open tab and come back.
- **An action fails with a message:** read the message aloud — it is a real server rule — and move to the next beat. Never reseed live.
- **Numbers don't match the sheet** (someone clicked before the demo): don't explain the diff; read the formula off the Payments page — the formula line shows its own inputs.
- **Everything down:** walk the code instead — `src/lib/domain.ts` (`computeLedger`) and `src/app/projects/actions.ts` (`decideChange`, `raiseChange`) on the screen, explained by Usman. No slides, no video.

---

## Likely judge questions

1. **What's the stack?** Next.js 16 App Router with server actions, Drizzle ORM on Neon Postgres, deployed on Vercel from `main`. Sessions are signed `jose` JWTs in httpOnly cookies, passwords hashed with bcrypt, every input validated with zod on the server.

2. **What stops the contractor from approving his own quote, or the owner from confirming a payment?** Every action re-checks the role on the server against the project's `ownerId` / `contractorId` — e.g. `decideChange` returns "Only the owner approves a change." Hiding the button is UX; the server check is the security.

3. **How does this actually prevent disputes?** Work on a change stays locked until it has a contractor's price and an owner's approval, and a payment only counts after the receiver confirms it. Every step is in an append-only audit trail with who, when and device, so the settlement is something both already agreed to line by line.

4. **Why not just a static page or a spreadsheet?** A spreadsheet has one editor and no rules — whoever holds it wins the argument. Here two separate accounts must each act, the server enforces the order of steps, and the bill recalculates from the database every time.

5. **Is the audit trail really tamper-proof?** The app has no update or delete path for audit rows — only inserts, written in the same action as the change. Honest gap: it's enforced in the application today; the next step is a Postgres trigger/REVOKE so even a direct DB login can't alter it.

6. **What if the contractor files his own mistake as a "site condition" to get paid?** He can, but it only becomes a cost if the owner approves it — a disputed category is simply rejected with a reason, which is required and logged. Contractor errors themselves are forced to Rs 0 on the server, regardless of what the form sends.

7. **Net payable is Rs 1.28M — is that due today?** It's the balance on the whole contract, using the formula Baseline + additions − deductions − confirmed paid. Milestone verification tells the owner which part of it is earned; showing "due now" separately is a small next step.

8. **What's next?** WhatsApp notifications when it's your turn (quote, approve, confirm), blueprint versioning attached to each change order, and a real PDF export of the settlement. After that, Urdu UI, since most contractors will use this on a phone.

(Spare) **Where are photos stored?** As data URLs in Postgres, capped at 2 MB and JPG/PNG/WebP only, checked on the server — fine for a demo; production moves them to object storage.

## Added after the script was written: who can log in

- **Owners** sign up themselves (`/signup` is owner-only).
- **Contractors cannot sign up.** When the owner starts a project (`/projects/new`), they either pick a
  contractor they already added or choose **Add new contractor** and set the contractor's name, login email
  and password, then share it on WhatsApp / in person. The project header shows the owner
  "Contractor signs in with …". The contractor only ever sees projects they were added to.
- Optional 30-second beat (if time): New project → Add new contractor → create → show the "Created
  contractor login" line in the Audit trail.
- Likely judge question: *"Why can't the contractor register?"* — The owner is the paying party and
  the one who brings the contractor onto the site; creating the login ties every contractor account to
  an owner, so no stranger can join a project, and the audit trail records who created the account.
