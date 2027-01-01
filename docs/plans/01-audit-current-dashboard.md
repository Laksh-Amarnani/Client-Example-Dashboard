# Plan 01: Audit the current dashboard

Status: Implemented
Implemented at: 2027-01-01 19:34:54 IST (UTC+0530)

## Goal
Find out, with real measurements, why the current dashboard is slow and what would put off a client. The result is `AUDIT.md` and a short build plan for your approval.

## Why this is next
The PRD makes the audit a gate: nothing is built before it. It confirms or overturns the choice to rebuild as a static site (a site that is just files, with no server program running).

## What will change
| Path | New or edit | What happens there | Why |
|---|---|---|---|
| `AUDIT.md` | New | Measurements, flaws, comparison, build plan | The deliverable you asked for |

No code, settings or dependency files change.

## Tools and libraries
| Name | What it does | Why this one |
|---|---|---|
| Python 3.13 virtual environment (a private package folder) outside the repo | Runs the current app | The app's packages are not installed, and this keeps the project untouched |
| `streamlit`, `pandas`, `plotly` | The app's own requirements | Needed to run it |
| Lighthouse (run through `npx`, which fetches it temporarily) | Scores mobile speed and accessibility | Your targets are stated in its scores |
| Chrome | Loads and screenshots the app | Already installed |

## How I will build it
1. Read `app.py`, `requirements.txt` and `train.csv` and note problems with file and line.
2. Install the app's packages in the temporary folder and start the app.
3. Time the parts separately: loading the libraries, reading the data, drawing the page.
4. Load the page in a phone-sized window and record what shows at 1, 3 and 10 seconds.
5. Run Lighthouse on mobile settings three times and take the middle result.
6. Measure the live site at https://client-example-dashboard.onrender.com/, both cold (asleep) and warm. Cold goes first, before anything else touches the site.
7. Review it as an impatient shop owner: what confuses, what stops payment.
8. Write `AUDIT.md`: each flaw with evidence, effect, fix and priority, split by the six slowness causes.
9. Compare improving the current app with rebuilding it, add the short build plan, and stop.

## Planned commits
None. The PRD says the gate has no commits. `AUDIT.md` and this plan stay uncommitted and go into the first setup commit on `instant-dashboard` after you approve. This is a deliberate exception to the usual 2 to 4 commits.

## Server cost and speed
No effect on the live service. The only load is a few visits to the Render site, which also wakes it. No caching or limits are needed and there is no language model cost.

## Risks and open questions
- A cold start can only be measured after the site has been idle, so do not open it beforehand.
- Timings on this computer are not the same as on Render or on a real phone. The audit will say which is which.
- The installed package versions may differ from Render's, because `requirements.txt` does not fix versions.
- The PRD allows extra markdown only as `docs/*.md`. This file is one folder deeper, in `docs/plans/`. Is that fine?

## How I will test it
The audit is done when every flaw has a file and line or a measurement, anything unmeasured says "not measured", and `git status` shows no code changes.

## Out of scope
Fixing anything, building the new site, deploying, and pushing.

## Changes during implementation
- Added `docs/notes/01-audit-current-dashboard.md` for the measurement method.
- Ran the cold test twice, because the first returned a 502 error.
- Nothing committed, as planned.

## Approval
Owner: Laksh Amarnani
Approved: Yes
Approved at: 2027-01-01 18:45:35 IST (UTC+0530)
