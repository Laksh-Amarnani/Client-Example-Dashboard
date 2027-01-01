# Plan 04: Instant sample dashboard (Milestone 3)

Status: Implemented
Implemented at: 2027-01-01 20:23:08 IST (UTC+0530)

## Goal
A visitor opens the link and sees a working, readable sales dashboard at once, then filters, searches and downloads it.

## Why this is next
The data engine is done. This is the first thing a client can see.

## What will change
| Path | New or edit | What happens there | Why |
|---|---|---|---|
| `src/brand.config.ts`, `public/logo.svg` | New | Client name, logo, colour, currency | One place to customise |
| `src/render/` | New | Turns figures into page content and drawn charts | Used both when building and in the browser |
| `src/app/session.ts` | New | Holds the rows, applies filters and search, builds the download | One place for behaviour |
| `src/worker/worker.ts`, `src/app/main.ts` | New, edit | A web worker (a second thread) answers filter requests | Page stays responsive |
| `build/plugin.ts`, `vite.config.ts` | New, edit | Builds the sample into the page and checks the brand colour | Numbers show before any script |
| `index.html`, `src/styles.css`, `tsconfig.json` | Edit | Layout, light theme, settings | Screen |
| `tests/unit/` | New | Tests for formatting, filters, export, escaping | Proof |

## Tools and libraries
| Name | What it does | Why this one |
|---|---|---|
| `@types/node` | Type descriptions for build code that reads files | Type check of the build step |

## How I will build it
1. Brand file, colour check, number formats and theme.
2. Cards, charts, insights and the pre-built sample (without customer names).
3. Filters, searchable table of 50 rows per page, and CSV download.

## Planned commits
`feat(brand): add config file, light theme and number formats`
- add brand settings, logo and colour check
- add money and date formats with tests

`feat(dashboard): add cards, charts, insights and prebuilt sample`
- add page content and charts
- build the sample into the page

`feat(dashboard): add filters, searchable table and export`
- add filtering, search and paging
- add safe CSV download and tests

Then the docs commit and a merge into `main`.

## Server cost and speed
No server. Sample rows download only when the visitor first uses a filter.

## Risks and open questions
Category and region filters allow one choice at a time, which is easier on a phone.

## How I will test it
Type check, tests and build. Open the built page at phone width, with scripts on and off.

## Out of scope
Uploads, speed tuning and deploying.

## Changes during implementation
- Filtering and export logic went into the second commit with its tests; the third adds the worker and page events.

## Approval
Owner: Laksh Amarnani
Approved: Yes
Approved at: 2027-01-01 20:20:35 IST (UTC+0530) (given in advance by the owner's instruction to continue through all milestones)
