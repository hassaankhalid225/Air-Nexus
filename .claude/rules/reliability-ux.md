# Reliability & UX Checklist (from our own QA findings)

Apply to every feature before calling it done:
- **Never navigate to an error page for an expected "no".** Disable the control (with a tooltip
  explaining why) and make the server action return quietly / with a message.
- **Lock buttons while their action runs** (`useFormStatus` → `disabled`), so double/rapid clicks
  can't duplicate votes, posts or deletes.
- **Confirm destructive actions** (delete, remove, cancel) with a dialog.
- **Validate dates/times for real** (no 31 Feb, sensible year range, 00:00–23:59) — and show the
  error next to the field, never crash.
- **File inputs** show the size limit and check it in the browser before upload.
- **Judges must never see an empty screen**: seed realistic data; new/empty users get a
  "popular / discover" view instead of a blank feed; demo accounts are pre-joined/pre-populated.
- **Counters must match reality** (e.g. exclude cancelled items from "upcoming").
- **New accounts land on the main Home page**, signed in, no email confirmation step.
- **Light mode by default** for every visitor; a toggle switches to dark and is remembered.
- Every list: loading, empty, error and success states. Every form: inline errors, pending state.
