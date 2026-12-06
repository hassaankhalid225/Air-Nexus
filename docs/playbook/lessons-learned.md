# Lessons Learned (Campus Connect, uni round) — don't repeat these

| What happened | Rule now |
|---|---|
| Live site served old code; every push needed "Promote to Production" | Vercel Production Branch Tracking = `main` set during the first deploy |
| Every page returned 500 after a push | Migrate Neon **before** pushing code that needs the new schema |
| 500 because env var was `STORAGE_URL` not `DATABASE_URL` | Neon prefix `DATABASE`; code reads URL defensively |
| Migration hung for minutes | `lock_timeout`, apply non-conflicting statements, never leave a migrator running |
| Supabase "Confirm email" blocked demo accounts; email quota | Own email+password auth in our DB; no email-based flows |
| Google login returned to `localhost` | Provider Site URL + redirect allow-list = live domain |
| Many branches, Claude listed as contributor, default branch wrong | Single `main`, author = team member, no AI trailers, set default branch at creation |
| A second Claude session pushed to the same repo | One session commits/pushes; agents only edit files |
| Join-gated actions led to an error page | Disable control + tooltip; server returns quietly |
| Double clicks duplicated actions | Lock buttons while pending |
| Deletes had no confirmation | Confirm dialog on destructive actions |
| Bad dates crashed the form | Real calendar validation + inline errors |
| 4 MB upload failed silently | Vercel ~4.5 MB cap → 3 MB limit shown + checked client-side |
| Judges' new accounts saw an empty feed | Discover/popular fallback + rich seed data + demo accounts pre-joined |
| "Upcoming" counter included cancelled events | Counters filter by status |
| Hero 3D blank for ~5 s on phones | Poster image painted instantly, light lighting bundle, lazy secondary scenes |
| Underline cut through "p"; ribbon clipped | Swoosh below descenders; line masks padded; check 1440 + 1920 |
| Gaps either side of the app on wide screens | Full-width app shell |
| Dark mode followed the OS unexpectedly | Light by default, toggle remembered |
| Local Postgres in the cloud container kept stopping | Check DB is up before tests; prefer testing against Neon dev branch |
