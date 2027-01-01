# Architecture: Instant Retail Sales Dashboard

## 1. System overview
```text
flowchart LR
  H[Static host] -->|files only| P[Page]
  F[Local file] --> W[Web worker]
  P <--> W
  W -. xlsx only .-> X[Excel reader chunk]
```

## 2. Tech stack
| Choice (latest stable) | Why | Rejected |
|---|---|---|
| Static site, TypeScript, Vite | Instant, private, small | Streamlit (server), Next.js (unused server) |
| Plain DOM, own SVG charts | Smallest, pre-renderable | React, Plotly, Chart.js (weight) |
| Papa Parse; SheetJS from cdn.sheetjs.com tarball | Robust reading | Manual split; stale npm `xlsx` |
| Vitest, Playwright, Lighthouse CLI | Unit, browser, targets | Jest, manual |
| Netlify (Vercel, Pages work) | Custom headers, free | Render web service (cold start) |

## 3. Concepts used and why
- Pre-render sample into `index.html` (fast LCP); lazy `import()` for sample rows and Excel reader.
- Web worker keeps page responsive; pagination keeps table light.
- Validate at file reading; one `esc()` for all output; export prefixes `'` to non-number text starting `= + - @`, tab or return.

## 4. Project structure
- `src/brand.config.ts`, `src/styles.css`: client settings, theme
- `src/data/`: pure read, clean, detect, aggregate, insights, export
- `src/render/`: data to HTML strings (also used at build)
- `src/app/`, `src/worker/`: state and events; worker entry
- `public/` (logo, `_headers`), `scripts/` (pre-render, test data, `check-totals.py`), `tests/`, `docs/screenshots/`

## 5. Database design
None. In worker memory: `Dataset{columns,rows,sheet,source}`, `Column{name,type,blanks}`, `Mapping{role: column index or price×qty}`, `CleanReport{counts,dateOrder}`, `Filters`, `Summary{cards,series,insights}`. `train.csv` is the sample source; customer names are not shipped.

## 6. Access control design
No sign-in, roles or sessions. One public route `/`. Data never leaves the visitor's browser.

## 7. API design
No HTTP API. Worker messages, numbered so stale replies are ignored:

| Send | Reply |
|---|---|
| `open{file}`, `sheet{name}` | `sheets`, `ready`, `error{type,size,rows,empty,corrupt,password,unknown}`, `progress` |
| `remap{mapping,dateOrder,keepDuplicates}` | `ready` |
| `query{filters}`, `export{filters}` | `view`, `csv` |

Cancel terminates and restarts the worker. FR map: 02-03 build and headers; 10-13 `app`, `worker`; 20-23 `data`; 24-29 `data`, `render`; 40 config; 01, 41 documents.

## 8. Frontend architecture
- One page: header and upload, dropdowns and cleaning note, filters, cards, insights, charts, table.
- States: sample, reading, choose sheet, ready, summary, no matches, error banner.
- ID: header (id, code, phone, mobile, pin, zip, postal, invoice/order no), leading zeros or fixed-length long digits.
- Date or number: 80%+ of non-blank values parse. Money by symbol or header (sales, amount, revenue, total); quantity by header (qty, units).
- Category: ≤50 distinct or under 5% distinct. Price, rate, MRP, cost never auto-picked as sales.
- One column under 640 px, fixed chart heights, system fonts, real form elements, `aria-live`.
- Show the file's currency symbol; if mixed, show none and warn.

## 9. Security architecture
| Threat | Control |
|---|---|
| Script or formula injection | `esc()`, CSP, export neutralising |
| Data leaving device | `connect-src 'none'`, request test |
| Huge or crafted file, parser flaw | Size and row limits, worker, current SheetJS, `npm audit` |

`_headers`: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; worker-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`, plus `nosniff` and `no-referrer`. No inline styles. GitHub Pages cannot set these; say so in README.

## 10. Configuration
- `.env.example`: `BASE_PATH=/` (use `/<repo>/` on GitHub Pages).
- `brand`: `clientName, logo, mainColor, currency:"USD", locale:"en-US", dayFirst:true, credit`.

## 11. Testing strategy
- Unit: number and date formats (incl. `03/04/2026`), duplicates, total rows, never-sum rules, guesses, insights, export, escaping.
- Files: `train.csv`; messy (also 2-sheet xlsx); no dates; unusual names; generated 50,000 rows. Compare with `check-totals.py` (standard library only).
- End to end at phone size: no-JS sample, bad files, filters, export; visitor can use own data and no request or storage holds file content.
- Lighthouse mobile, local build and live, median of 3.

## 12. Deployment and operations
`npm run dev | test | build | preview`. Netlify: `npm run build`, publish `dist`. Vercel needs headers in `vercel.json`. Render keeps deploying `main`. Roll back by redeploying.

## 13. Decision log
- No backend: instant and private; speed depends on the device.
- No framework, own charts: light; more hand-written code.
- Pre-render: fast; extra build step.
- Strict CSP: enforces privacy; no analytics.
- Keep Streamlit files: `main` stays safe; two apps in one repo.

## 14. Build order
Gate: `AUDIT.md`. M1: §4, 9, 10. M2: §5, 8. M3: §3, 8. M4: §7. M5: §11, 12.
