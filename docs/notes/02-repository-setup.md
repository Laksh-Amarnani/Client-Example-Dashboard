# Notes 02: repository setup

## What exists
A static site skeleton beside the untouched Streamlit app (`app.py`, `requirements.txt`, `train.csv`). `npm ci`, then `npm run dev`, `npm test`, `npm run build`, `npm run preview`. Output is `dist/`.

## Pieces
- `vite` 8.4.6, `typescript` 7.1.2, `vitest` 5.1.2, pinned exactly. `tsc` only checks types (`noEmit`); Vite builds.
- `vite.config.ts`: `BASE_PATH` sets the site base, read with `loadEnv` so Node type definitions are not needed. `modulePreload.polyfill` is off because it calls `fetch`, which the security headers block.
- `public/_headers`: copied to `dist/`. `connect-src 'none'` enforces that uploaded data cannot be sent. Load code and data with `import()`, never `fetch`. No inline scripts or styles.
- `tests/unit/headers.test.ts`: fails if `connect-src 'none'` is removed.

## Gotchas
- `_headers` works on Netlify only; the dev and preview servers ignore it, so policy violations do not show locally.
- `src/app/main.ts` only imports CSS, so the build currently emits no JavaScript.
- The commit check lives in `.git/hooks/commit-msg` and is not cloned. Recreate it from `PRD.md` rule 0.1.8.
- Git on Windows converts line endings to CRLF in the working copy.

## Server
Static files only: no CPU, memory or runtime limits to monitor.
