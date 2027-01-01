# Plan 05: Own files (Milestone 4)

Status: Implemented
Implemented at: 2027-01-01 20:24:55 IST (UTC+0530)

## Goal
A client drops in their CSV or Excel file and gets their own dashboard, without the file leaving their device.

## Why this is next
The sample dashboard works. This is what gives a client a reason to pay.

## What will change
| Path | New or edit | What happens there | Why |
|---|---|---|---|
| `src/app/upload.ts` | New | File type and size checks, plain error messages | One place for upload rules |
| `src/data/xlsx.ts`, `src/data/read.ts` | New, edit | Reads Excel sheets into the same shape as CSV | Excel support |
| `src/render/upload.ts` | New | Column dropdowns and cleaning note | Lets the client correct guesses |
| `src/worker/worker.ts`, `src/app/main.ts`, `index.html`, `src/styles.css` | Edit | Drag and drop, button, cancel, sheet choice | Screen |
| `tests/unit/` | Edit and new | Tests for reading, checks and choices | Proof |
| `package.json`, `package-lock.json` | Edit | Add the Excel reader | Needed for `.xlsx` |

## Tools and libraries
| Name | What it does | Why this one |
|---|---|---|
| `xlsx` (SheetJS, from cdn.sheetjs.com) | Reads Excel files | Named in the architecture; the npm copy is out of date |

## How I will build it
1. Add the file button, drag and drop, checks and messages.
2. Read each new file in its own worker, so a bad or cancelled file leaves the current screen alone.
3. Read Excel sheets, and ask which one when there are several. The reader downloads only for Excel files.
4. Add column dropdowns, the day or month switch, the duplicates switch and the cleaning note.

## Planned commits
`feat(upload): add drag and drop, worker parsing and errors`
- add file checks and messages
- read CSV files in a worker with cancel

`feat(upload): add excel sheets, column dropdowns and cleaning note`
- add Excel reading and sheet choice
- add column choices and the cleaning note

Then the docs commit and a merge into `main`.

## Server cost and speed
No server. Limits of 20 MB and 200,000 rows protect the visitor's device.

## Risks and open questions
Unusual Excel layouts, such as a title above the headings, will be read poorly. "Back to sample" reloads the page.

## How I will test it
Unit tests and a build. Upload real files in a browser in the next milestone's automated tests.

## Out of scope
Old `.xls` files, combining sheets, deploying.

## Approval
Owner: Laksh Amarnani
Approved: Yes
Approved at: 2027-01-01 20:20:35 IST (UTC+0530) (given in advance by the owner's instruction to continue through all milestones)
