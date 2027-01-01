# Plan 06: Hardening and documentation (Milestone 5)

Status: Implemented
Implemented at: 2027-01-01 20:28:03 IST (UTC+0530)

## Goal
Prove the new dashboard meets the speed, accessibility and privacy targets, and make it easy to hand to a new client.

## Why this is next
All features exist. Nothing has yet been tested end to end in a real browser.

## What will change
| Path | New or edit | What happens there | Why |
|---|---|---|---|
| `scripts/serve.mjs` | New | Serves the built site with the security headers and compression | Tests what a host would send |
| `playwright.config.ts`, `tests/e2e/` | New | Browser tests on five files, bad files, privacy and phone layout | Proof |
| `index.html`, `src/` | Edit | Fixes found by the checks | Targets |
| `README.md`, `docs/screenshots/` | New | Running, deploying, customising | Handover |
| `AUDIT.md` | Edit | After numbers beside the before numbers | Your brief |
| `package.json`, `.gitignore`, `tsconfig.json` | Edit | Browser test command and settings | Needed |

## Tools and libraries
| Name | What it does | Why this one |
|---|---|---|
| `@playwright/test` | Drives a real browser, using the installed Chrome | Named in the architecture |
| Lighthouse through `npx` | Speed and accessibility scores | Your targets |

## How I will build it
1. Serve the built site with headers, run Lighthouse and fix what it finds.
2. Write the browser tests and fix what they find.
3. Write the README with screenshots and report the numbers.

## Planned commits
`perf(app): meet mobile speed and accessibility targets`
`test(e2e): cover five files, privacy and phone layout`
`docs(readme): add screenshots, deploy and customising steps`

Then the docs commit and a merge into `main`. No push without your word.

## Server cost and speed
Static files only.

## Risks and open questions
Scores on this computer are not the same as on a live host or a real phone.

## How I will test it
Unit and browser tests, and three Lighthouse runs with the middle result reported.

## Out of scope
Deploying and pushing.

## Changes during implementation
- The performance commit is small: the first Lighthouse run already met the targets.
- Not pushed; waiting for the owner's word.

## Approval
Owner: Laksh Amarnani
Approved: Yes
Approved at: 2027-01-01 20:20:35 IST (UTC+0530) (given in advance by the owner's instruction to continue through all milestones)
