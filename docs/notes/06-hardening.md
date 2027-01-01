# Notes 06: hardening

## Tooling
- `scripts/serve.mjs`: serves `dist/` gzipped with the headers from `public/_headers`. Use it for browser tests and Lighthouse; the Vite preview sends no headers.
- `playwright.config.ts`: builds, serves on port 4179, uses the installed Chrome at 360x800.
- Every browser test fails on a console error, which catches policy violations.

## Gotchas
- The filter form and the column chooser both have selects named `category` and `region`. Scope selectors to `#filters` or `#columns`.
- The privacy test calls `fetch` on purpose and expects the policy to block it.
- The totals in `dashboard.spec.ts` are tied to `train.csv`.

## Figures
See "After the rebuild" in `AUDIT.md`. Sample rows (about 1 MB, compressed in transit) load on the first filter; loading them when the browser is idle would remove that delay at the cost of data on phones.
