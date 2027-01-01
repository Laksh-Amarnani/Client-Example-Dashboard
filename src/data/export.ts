import { parseNumber } from "./clean";

// A spreadsheet runs text starting with these as a formula; real numbers are left alone.
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) && parseNumber(value) === null ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** The leading mark makes Excel read the file as UTF-8. */
export function toCsv(columns: string[], rows: string[][]): string {
  return "\uFEFF" + [columns, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
