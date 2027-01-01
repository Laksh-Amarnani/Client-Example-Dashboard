# Plan 03: Data engine (Milestone 2)

Status: Implemented
Implemented at: 2027-01-01 20:17:58 IST (UTC+0530)

## Goal
Turn the rows of a CSV file into clean, understood data and the figures a dashboard needs. There is no screen yet. This part decides whether a client's totals are right.

## Why this is next
The setup is done. The sample dashboard (Milestone 3) and uploads (Milestone 4) both use this code.

## What will change
| Path | New or edit | What happens there | Why |
|---|---|---|---|
| `src/data/types.ts` | New | Shared shapes: dataset, column, role choices, cleaning report, summary | One definition for all files |
| `src/data/read.ts` | New | Reads CSV text, handles two encodings (ways of storing characters), fixes blank or repeated headings, enforces 200,000 rows | Entry point |
| `src/data/clean.ts` | New | Reads numbers and dates, removes blank, total and duplicate rows, counts every change | Correct totals |
| `src/data/detect.ts` | New | Classes each column and guesses the seven roles | Automatic dashboard |
| `src/data/aggregate.ts` | New | Headline figures, sales over time, top items, category and region totals, general summary | What the screen shows |
| `src/data/insights.ts` | New | Up to five sentences from fixed rules | PRD FR-28 |
| `scripts/check-totals.py` | New | Totals `train.csv` on its own, sharing no code with the app, and saves the result | Independent check |
| `tests/fixtures/` | New | Small messy, no-date and odd-name files, plus the saved totals | Repeatable tests |
| `tests/unit/` (one file per `data` file) | New | Tests for the rules below | Proof |
| `package.json`, `package-lock.json` | Edit | Add the CSV reader at an exact version | Needed by `read.ts` |

## Tools and libraries
| Name | What it does | Why this one |
|---|---|---|
| `papaparse` | Splits CSV text into rows, including quoted commas | Named in the architecture |
| `@types/papaparse` | Type descriptions for it | Without it the type check fails |
| Python standard library | Runs the totals check | Independent of the app, nothing to install |

## How I will build it
1. Read CSV text into headings and rows. Try UTF-8 first, then the older Windows encoding.
2. Read numbers: currency symbols, spaces, Indian and US commas, bracketed negatives.
3. Read dates. A part above 12 fixes day or month order for the whole column. If none is above 12, use day first, and record that it was a guess.
4. Drop blank rows and "Total" rows. Remove rows identical in every column, with a switch to keep them. Count everything.
5. Class each column: date, money, quantity, category, ID or text. IDs, phone numbers and postcodes are never summed.
6. Guess date, sales, quantity, product, category, region and order number from headings, then types. A unit price is never picked as sales. Offer price times quantity if there is no total.
7. Work out the headline figures and chart totals. Leave out anything the data cannot support.
8. Give a general summary when there is no date or sales column.
9. Write the insights. Show fewer rather than invent one.
10. Write the totals script and compare the app's sample figures with it.

## Planned commits
On `instant-dashboard`.

`feat(data): read csv and clean numbers, dates and duplicates`
- add reading, headings and row limit
- add number and date reading, cleaning report
- add tests and fixtures

`feat(data): detect column types and guess column roles`
- add column classes and never-sum rules
- add role guesses and calculated sales
- add tests, including unusual column names

`feat(data): compute headline figures, series and insights`
- add figures, chart totals and general summary
- add rule-based insights
- add the independent totals check and its test

After the final docs commit, I will merge into `main` by moving it forward, as in Milestone 1.

## Server cost and speed
No server and no cost. This runs in the visitor's browser. Each step reads the rows once or a few times, so time grows in line with file size. All rows are held in memory, which is why there is a 200,000 row limit. I will time 50,000 generated rows in a test and report the figure; the timing is recorded, not a pass or fail.

## Risks and open questions
- Guessing will sometimes be wrong for unusual files. The dropdowns in Milestone 4 are the fix.
- Removing duplicates may merge two real identical sales. It is counted and can be undone.
- A month counts as complete unless it is the last one in the data and the data stops before its last day. The month-to-month insight skips incomplete months.
- Files mixing different currencies get a warning and no symbol.
- Nothing is visible in a browser after this milestone.
- Should this merge into `main` like Milestone 1? I have planned it. Delete that line if not.

## How I will test it
The type check, tests and build pass. On `train.csv` the app gives 9,800 rows, total sales 2,261,536.78 and 4,922 orders, matching the Python script to 0.01. The messy file gives hand-checked totals and counts. `app.py`, `requirements.txt` and `train.csv` are unchanged.

## Out of scope
Any screen, filters, export, Excel files, file size checks, the background worker, and pushing.

## Changes during implementation
- Added a `number` column type for plain numbers, as the architecture describes, so they are never summed as money.
- Added a distinct-value count per column, to guess the product when headings do not help.
- Measured: 50,000 generated rows analysed in about 0.5 s on this computer.

## Approval
Owner: Laksh Amarnani
Approved: Yes
Approved at: 2027-01-01 20:16:10 IST (UTC+0530)
