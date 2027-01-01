# Notes 03: data engine

## Pipeline (`src/data/`, pure, no DOM)
`readCsv` → `cleanRows` → `detectColumns` → `guessMapping` → `buildRecords` → `summarise`, `insights`. Without a date or sales column, call `generalSummary`. Rows stay as strings until `buildRecords`, so changing a role needs only the last two steps. There is no single entry function; `tests/unit/aggregate.test.ts` (`analyse`) shows the order.

`papaparse` 5 splits CSV and guesses the delimiter. `scripts/check-totals.py` writes `tests/fixtures/expected-totals.json`; rerun it if `train.csv` changes.

## Rules that are not obvious
- `parseNumber` accepts only US or Indian grouping. `12,50` and `1.234,56` return null and are counted, not misread.
- `dateOrder`: majority of values with a part above 12 wins; a tie or no proof uses the caller's default. The losing format then counts as a bad date.
- A total row is a label (`Total`, `Subtotal`, `Grand Total`) followed only by numbers, so a product named "Total" survives.
- Duplicates compare every trimmed cell. A row ID column therefore prevents any removal.
- ID headers win over values. Without one, digits with a leading zero, or a fixed length of 8 or more, are IDs unless the header says money or quantity.
- `number` is a column type for numbers that are neither money nor quantity. It is never picked or summed.
- Price times quantity is used only when no total column exists (`Mapping.calculated`).
- Product without a matching header is the text column with the most distinct values.
- The month-change insight drops the latest month unless data reaches its last day. The first month is not checked and may be partial.

## Limits and cost
`MAX_ROWS` 200,000 (`read.ts`). Every step is linear in rows, times columns for detection, except sorting of groups. All rows are in memory. 50,000 four-column rows: 455 to 480 ms on the development laptop; real files with more columns will be slower. File size limits are not here.

## Gotchas
- Detection tries both date orders, so it does not depend on the later choice.
- UTF-16 files are rejected as corrupt.
- `generalSummary` skips unit price columns but sums any money or quantity column.
