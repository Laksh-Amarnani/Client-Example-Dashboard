# Plan 02: Repository setup (Milestone 1)

Status: Implemented
Implemented at: 2027-01-01 20:05:27 IST (UTC+0530)

## Goal
Prepare a safe place to build the new dashboard. All work happens on a new branch (a separate line of history), `main` is not touched while building, and the branch is merged into `main` when the milestone passes its checks.

## Why this is next
The audit is done and recommends a static site. Every later milestone needs the branch, the commit check and a site that builds.

## What will change
| Path | New or edit | What happens there | Why |
|---|---|---|---|
| `.git/hooks/commit-msg` | New, local only | Rejects commit messages that carry attribution | PRD rule 0.1 |
| `.gitignore` | New | Ignores installed packages, build output, `.env`, Python caches and the forbidden files | Keeps junk out of history |
| `PRD.md` | Edit | Allow merging into `main` after a milestone passes; allow `docs/plans/` and `docs/notes/` | Matches your instruction and these plan files |
| `package.json`, `package-lock.json` | New | Lists the tools, their exact versions and the commands | Audit flaw 16: versions were not fixed |
| `tsconfig.json` | New | Settings for TypeScript (JavaScript with type checks) | Catches mistakes at build time |
| `vite.config.ts` | New | Build settings, including the site's base address | Needed for GitHub Pages |
| `index.html`, `src/app/main.ts`, `src/styles.css` | New | An almost empty light page | Proves the site builds |
| `public/_headers` | New | Security rules sent by the host, including no outgoing data requests | Backs the privacy promise |
| `.env.example` | New | The one setting, the base address | PRD rule |
| `tests/unit/headers.test.ts` | New | Checks the privacy rule is still in `_headers` | Stops it being removed by accident |

The old app (`app.py`, `requirements.txt`, `train.csv`) is not changed.

## Tools and libraries
| Name | What it does | Why this one |
|---|---|---|
| `vite` | Builds the static site | Small output, named in the architecture |
| `typescript` | Type checking | Named in the architecture |
| `vitest` | Runs tests | Shares Vite's settings |

Other libraries are added in the milestone that first uses them.

## How I will build it
1. Create the branch `instant-dashboard` from `main`. The uncommitted documents move with it.
2. Install the commit check and try it with a bad message.
3. Add `.gitignore` and update the two rules in `PRD.md`.
4. Commit the documents and the audit.
5. Add the project files and install the three tools.
6. Add the empty page, the security headers and the test.
7. Run the type check, test and build, then commit.
8. After the final docs commit, switch to `main` and merge the branch. The merge only moves `main` forward, so it creates no extra commit.

## Planned commits
Both are on `instant-dashboard`.

`chore(repo): set up branch, ignore rules and audit report`
- add ignore rules
- add product, architecture and audit documents
- add the audit plan and notes

`chore(app): scaffold static site, test runner and headers`
- add the site skeleton with locked versions
- add security headers and their test
- add the example settings file

## Server cost and speed
No change to the live service. The new page needs no server. Installing the tools uses some disk space on your computer only. No caching, limits or language model cost.

## Risks and open questions
- The merge is on your computer only. Nothing is pushed, so Render does not change. If you later push `main`, Render will redeploy; `app.py` is unchanged, so it should behave the same.
- The branch name comes from your first brief. Say if you want another name.
- The original brief said not to merge until you say so. I read your latest instruction as permission to merge once this milestone passes. Should later milestones merge the same way?
- A later host may try to install the Python packages because `requirements.txt` is present. To be checked in Milestone 5.

## How I will test it
- A commit message containing a forbidden word is rejected.
- The type check, test and build commands succeed.
- The built page opens in a preview.
- `git diff 23267ae -- app.py requirements.txt train.csv` shows nothing.
- After the merge, `git status` is clean and `main` and `instant-dashboard` point to the same commit.

## Out of scope
The data engine, the dashboard, uploads, the README, deploying, pushing, and fixing the three problems in `app.py`.

## Approval
Owner: Laksh Amarnani
Approved: Yes
Approved at: 2027-01-01 20:04:32 IST (UTC+0530)
