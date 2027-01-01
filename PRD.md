# PRD: Instant Retail Sales Dashboard

## 0. Non-negotiable build rules (read first, follow always)
### 0.1 Git and commits
1. `git init` (branch `main`) before any code. This repo already exists, so do not re-initialise. Build on branch `instant-dashboard`.
2. Commit with the developer's configured identity. Never change it, never use `--author` or `--reset-author`, never add yourself as author or committer.
3. Messages contain only what the developer would write. Forbidden in subject and body: `Co-Authored-By:` trailers, "Generated with", "Claude", "Anthropic", "AI-generated", "AI assistant", robot emojis, any credit to a tool or assistant.
4. One commit per cohesive chunk of 3 to 4 related features. Each builds, passes tests and includes its tests. No "wip", "fix typo" or "update" commits.
5. Conventional Commits: `type(scope): summary`, imperative, lowercase, 72 characters max, no full stop, blank line, 2 to 4 bullets. Types: feat, fix, refactor, test, docs, chore, perf.
6. Run `git status` and `git diff --staged` before every commit. Never commit `.env`, secrets, uploads, `node_modules`, build output or dumps.
7. Do not work directly on `main`. Merge `instant-dashboard` into `main` (fast-forward) only after a milestone passes its checks. Push only `instant-dashboard`, only after tests pass. Never push `main`, add remotes, open pull requests or force.
8. First step: save this as `.git/hooks/commit-msg` and `chmod +x` it (local, never committed):
```sh
#!/bin/sh
if grep -qiE "co-authored-by|claude|anthropic|generated with|ai-generated" "$1"; then
  echo "Commit rejected: remove attribution or tool mentions from the message." >&2
  exit 1
fi
```
### 0.2 Files you must NOT create
- No `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.cursorrules` or similar, and no `.claude/` directory in the project. Add `CLAUDE.md`, `AGENTS.md`, `.claude/` to `.gitignore`.
- No mention or credit of any AI tool anywhere: README, comments, footer, metadata, docs, images, badges.
- Only these markdown files: `README.md`, `PRD.md`, `architecture.md`, `AUDIT.md`, `docs/plans/*.md`, `docs/notes/*.md`, and `docs/*.md` if truly needed.
### 0.3 Working rules
- Audit first, then STOP for approval. Then build in milestone order, verifying each.
- Secrets only from environment variables; ship `.env.example` with placeholders.
- Simple readable code. Validate input on the server and never trust the client (no server here: validate every file and cell as it is read).
- Keep `app.py`, `requirements.txt`, `train.csv` unchanged. Never guess a measurement; write "not measured".

## 1. Overview
The owner's sample dashboard for freelance clients takes up to 2 minutes to open, scores poorly on Lighthouse and handles one dataset. Replace it with a static in-browser app: sample visible almost instantly, client's own CSV/XLSX turned into a dashboard, files never uploaded, rebranded from one config file.

## 2. Owner's reasoning and decisions
- DECISION: Phase 1 is an audit with no code changes: read the repo, run it, measure load, run Lighthouse; split causes (Render cold start, Streamlit, imports, data loading, caching, charts); review as an impatient shop owner on a phone at 1, 3 and 10 s.
- DECISION: `AUDIT.md` gives problem, evidence, effect, fix, priority. Compare optimising Streamlit with a static no-backend app (preferred unless strongly argued against). Show audit and short plan, then stop.
- DECISION: Static site for Vercel, Netlify or GitHub Pages. Excel reader loads only for Excel files; large files parsed in a web worker.
- DECISION: Mobile Lighthouse on production: Performance 90+, Accessibility 90+, LCP under 2.5 s.
- DECISION: Clean light phone-friendly design, large numbers, no technical words; say files stay in the browser.
- DECISION: Client name, logo, main colour and currency in one config file.
- DECISION: Test at least 5 files, check totals independently, report real before and after numbers including misses.
- DECISION: Streamlit app keeps working on `main`; README gets screenshots, live link placeholder and customising steps.

## 3. Goals and non-goals
Goals: the Lighthouse targets above; totals correct to 0.01; all 5 test files work; 50,000 rows stay responsive.
Not in this version: accounts, database, backend, saved dashboards, `.xls`/`.ods`/PDF, `1.234,56` number style, merging files or sheets, custom charts, forecasting, tracking, other languages.

## 4. Users and areas
| Area | Who | Goal | Sign in |
|---|---|---|---|
| Sample (home) | Prospective client on a phone | Judge it in seconds | None |
| Own data (home) | Client | See their own sales | None |
| Branding (`src/brand.config.ts`) | Owner | Brand and deploy per order | Git and host only |

## 5. Access control matrix
Default deny. A visitor may view the sample, and upload, view and export their own file in their own tab; never another's. Only the owner changes branding or deploys.

| Action | Visitor | Owner |
|---|---|---|
| View sample | Allowed | Allowed |
| Upload, view, export | Own only | Own only |
| Others' files | Denied | Denied |
| Branding, deploy | Denied | Allowed |

## 6. Functional requirements
All for visitors unless stated. Each line is a yes/no check.
- **FR-01 Audit** (builder): `AUDIT.md` as in Section 2; nothing guessed; no code changed.
- **FR-02 Sample:** shows on open with no click, labelled as sample; numbers and charts visible before data scripts run.
- **FR-03 Privacy:** notice beside upload; no request carries file content.
- **FR-10 Upload:** drag and drop or button; `.csv`/`.xlsx` to 50 MB and 200,000 rows; "Back to sample".
- **FR-11 Sheets:** picker when more than one non-empty sheet.
- **FR-12 Large files:** worker with progress and working Cancel; Excel reader downloaded only for `.xlsx`.
- **FR-13 Bad files:** wrong type, empty, header only, corrupt, locked or oversized gives a plain message; current view stays.
- **FR-20 Types:** date, money, quantity, category, ID, text. Never sum IDs, phones, postcodes or unit prices.
- **FR-21 Guesses:** date, sales, quantity, product, category, region, order number in correctable dropdowns with "None"; offer "Price × Quantity" if there is no total.
- **FR-22 Cleaning:** reads currency symbols, Indian and US grouping, bracketed negatives; drops blank and total rows; removes exact duplicates (reversible); shows a count note.
- **FR-23 Dates:** a part above 12 fixes the column's order; otherwise use config, say so and offer a switch; unreadable dates are counted.
- **FR-24 Cards:** total sales, orders (or records), average, top category or product.
- **FR-25 Charts:** trend, top 10 items, category, region; omit any without data; each has a text alternative.
- **FR-26 Filters and table:** date, category, region drive everything; search; 50 rows per page; "Clear filters" when empty.
- **FR-27 No date or sales:** general summary of counts, common values and summable totals, no error.
- **FR-28 Insights:** up to 5 rule-based sentences, at least 3 when data allows; none invented.
- **FR-29 Export:** filtered rows as UTF-8 CSV with formulas neutralised.
- **FR-40 Branding** (owner): one file sets name, logo, colour, currency, locale, date order, credit; invalid or low-contrast colour fails the build.
- **FR-41 README** (owner): screenshots, live link placeholder, run, deploy, customise.

## 7. Non-functional requirements
- Performance: Lighthouse targets, CLS < 0.1, initial JS ≤ 80 KB gzipped, 50,000 rows < 10 s on a laptop, filter update < 500 ms.
- Security and privacy: values escaped, strict CSP, no third-party requests, nothing stored or tracked; no auth, secrets or rate limiting.
- Accessibility and layout: keyboard operable, contrast 4.5:1, 44 px targets, usable at 360 px.
- Logging, backup: no app logs; git is the backup.

## 8. Data and database requirements
No database, so no database users. Sample data is public and ships with the site. Uploaded data is sensitive and lives only in browser memory until the tab closes.

## 9. Key user flows
- Visit: open link → sample → filter or "Use your own file".
- Upload: pick file → check → choose sheet if needed → clean → dashboard or summary → correct dropdowns.
- New client: edit config and logo → build → deploy → send link.

## 10. Milestones and commit plan
**Gate:** `AUDIT.md` and short plan (local and live Render timings, Streamlit installed outside the repo). No commits. STOP.

| Milestone (verify) | Commits |
|---|---|
| 1 Setup (builds; hook rejects) | `chore(repo): set up branch, ignore rules and audit report`<br>`chore(app): scaffold static site, test runner and headers` |
| 2 Data engine (unit tests, totals) | `feat(data): read csv and clean numbers, dates and duplicates`<br>`feat(data): detect column types and guess column roles`<br>`feat(data): compute headline figures, series and insights` |
| 3 Sample (works without JS, 360 px) | `feat(brand): add config file, light theme and number formats`<br>`feat(dashboard): add cards, charts, insights and prebuilt sample`<br>`feat(dashboard): add filters, searchable table and export` |
| 4 Own files (5 files pass) | `feat(upload): add drag and drop, worker parsing and errors`<br>`feat(upload): add excel sheets, column dropdowns and cleaning note` |
| 5 Hardening (targets, README), then push | `perf(app): meet mobile speed and accessibility targets`<br>`test(e2e): cover five files, privacy and phone layout`<br>`docs(readme): add screenshots, deploy and customising steps` |

## 11. Definition of done
- [ ] All requirements met; access matrix and privacy tested; tests pass.
- [ ] Real before and after numbers reported; no secrets; `.env.example` present.
- [ ] No attribution or forbidden files; no direct work on `main`; `git status` clean; branch merged per rule 7 and pushed.

## 12. Assumptions and open questions
- Netlify by default; TypeScript, Vite, no UI framework. If the audit argues against a static app, revise these documents first.
- Segment and sub-category charts and segment filter dropped.
- USD, `en-US`, day first; limits 50 MB and 200,000 rows.
- Risk: duplicate removal may merge two real identical sales.
- Sample check figures: 9,800 rows, sales 2,261,536.78, 4,922 orders.
- Live site: https://client-example-dashboard.onrender.com/
- Open: Shift the 2015-2018 dates? Is the sample (with customer names) a public practice dataset?
