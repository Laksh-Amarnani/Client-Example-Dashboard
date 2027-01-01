import type { CleanReport } from "./types";

// US (1,234,567) or Indian (12,34,567) grouping, or plain digits. "12,50" is rejected.
const NUMBER = /^(?:(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d*)?|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)$/i;
const CURRENCY = /₹|\$|€|£|¥|\bINR\b|\bUSD\b|\bRs\b\.?/i;

export function currencyOf(value: string): string {
  const found = value.match(CURRENCY)?.[0];
  if (!found) return "";
  if (/^(rs|inr)/i.test(found)) return "₹";
  return /^usd$/i.test(found) ? "$" : found;
}

export function parseNumber(value: string): number | null {
  let s = value.replace(new RegExp(CURRENCY.source, "gi"), "").replace(/\s/g, "");
  let sign = 1;
  if (/^\(.*\)$/.test(s)) {
    sign = -1;
    s = s.slice(1, -1);
  }
  const signed = s.match(/^([+-]?)(.*?)(-?)$/)!;
  if (signed[1] === "-" || signed[3] === "-") sign = -sign;
  s = signed[2];
  return NUMBER.test(s) ? sign * Number(s.replace(/,/g, "")) : null;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const TIME = /(?:T|\s+)\d{1,2}:\d{2}.*$/;
const NUMERIC_DATE = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/;

function utc(year: number, month: number, day: number): number | null {
  if (year < 100) year += year < 70 ? 2000 : 1900;
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? time : null;
}

const monthNumber = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;

/** Returns UTC midnight in milliseconds, or null when the text is not a date. */
export function parseDate(value: string, dayFirst: boolean): number | null {
  const s = value.trim().replace(TIME, "");
  let m = s.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
  if (m) return utc(+m[1], +m[2], +m[3]);
  m = s.match(NUMERIC_DATE);
  if (m) return dayFirst ? utc(+m[3], +m[2], +m[1]) : utc(+m[3], +m[1], +m[2]);
  m = s.match(/^(\d{1,2})[\s-]([a-z]{3,9})[\s,-]+(\d{4}|\d{2})$/i);
  if (m && monthNumber(m[2])) return utc(+m[3], monthNumber(m[2]), +m[1]);
  m = s.match(/^([a-z]{3,9})[\s-](\d{1,2})[\s,-]+(\d{4})$/i);
  if (m && monthNumber(m[1])) return utc(+m[3], monthNumber(m[1]), +m[2]);
  return null;
}

/** Decides day or month first for a whole column. `ambiguous` means it was a guess. */
export function dateOrder(values: string[], fallbackDayFirst: boolean) {
  let dayProof = 0;
  let monthProof = 0;
  let unsure = false;
  for (const value of values) {
    const m = value.trim().replace(TIME, "").match(NUMERIC_DATE);
    if (!m) continue;
    const [a, b] = [+m[1], +m[2]];
    if (a > 12) dayProof++;
    else if (b > 12) monthProof++;
    else if (a !== b) unsure = true;
  }
  if (dayProof === monthProof) return { dayFirst: fallbackDayFirst, ambiguous: unsure || dayProof > 0 };
  return { dayFirst: dayProof > monthProof, ambiguous: false };
}

// A label such as "Total" followed only by numbers; a product called "Total" has other text.
function isTotalRow(row: string[]): boolean {
  const [label, ...rest] = row.map((c) => c.trim()).filter(Boolean);
  return /^(grand\s*total|sub\s*-?\s*total|total)\s*:?$/i.test(label) && rest.every((c) => parseNumber(c) !== null);
}

export function cleanRows(rows: string[][], keepDuplicates = false) {
  const report: CleanReport = { blankRows: 0, totalRows: 0, duplicates: 0 };
  const seen = new Set<string>();
  const kept = rows.filter((row) => {
    if (row.every((c) => !c.trim())) return !++report.blankRows;
    if (isTotalRow(row)) return !++report.totalRows;
    const key = JSON.stringify(row.map((c) => c.trim()));
    if (seen.has(key)) {
      report.duplicates++;
      return keepDuplicates;
    }
    seen.add(key);
    return true;
  });
  return { rows: kept, report };
}
