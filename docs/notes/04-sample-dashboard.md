# Notes 04: sample dashboard

## Pieces
- `src/app/session.ts`: `Session` holds rows, roles and cleaning choices. `view(filters)` returns everything the page shows; `export` returns CSV. Filters change figures; search changes only the table and the download.
- `src/render/view.ts`: `View` to HTML strings. Every file value goes through `esc`.
- `build/plugin.ts`: fills `%TOKENS%` in `index.html` from `train.csv` at build time, and provides `virtual:sample` and `virtual:brand.css`. It runs for the worker bundle too.
- `src/worker/worker.ts`: loads the sample on the first request, so a visitor who only reads downloads no rows (about 1 MB before compression).
- `src/brand.config.ts`: a pale or malformed `mainColor` fails the build.

## Non-obvious
- The sample session keeps duplicates: with unused columns removed, distinct sales look identical.
- Only six columns of `train.csv` are published.
- The content security policy forbids inline styles, so chart sizes are SVG attributes.
- Replies carry the request id; older ones are ignored.
- The build warns that imports lack file extensions under a future config loader. Harmless today.
- `@types/node` is for `build/` only.

## Cost
A filter is linear in rows plus a sort for the table. One region filter on 9,800 rows took 230 ms the first time, including the sample download, on the development laptop. The table renders 50 rows.
