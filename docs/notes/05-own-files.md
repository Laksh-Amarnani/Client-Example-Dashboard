# Notes 05: own files

## Flow
`main.ts` checks name and size (`upload.ts`, 20 MB), starts a new worker for the file and swaps it in only on `ready`. Errors and Cancel terminate that worker, so the screen and the old data are untouched. A workbook with several sheets keeps the new worker waiting for `sheet`.

## Pieces
- `src/data/xlsx.ts` with `xlsx` 0.20.3, installed from cdn.sheetjs.com (the npm registry copy is old). It is imported dynamically, so about 356 KB downloads only for `.xlsx` files.
- `read.ts` `toDataset` shapes both CSV and Excel rows.
- `src/render/upload.ts`: dropdown values are heading names; `toMapping` turns them back into positions.

## Non-obvious
- Excel dates are converted from serial numbers with `SSF`, not JavaScript `Date`, to avoid time zone shifts.
- Number cells lose their currency in the raw value, so the symbol is taken from the cell format.
- A zero-padded format keeps the displayed text, preserving codes such as `0012`.
- A file starting with the old Office signature is reported as password protected.
- Remapping resets all filters.
- "Back to sample" reloads the page.

## Limits
200,000 rows (`MAX_ROWS`), 20 MB. The whole workbook is held in the worker while its dashboard is open.

## Gotcha
Headings must be in the first used row. A title above them is read as the heading row.
