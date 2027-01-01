import { currencyOf, dateOrder, parseDate, parseNumber } from "./clean";
import { UNIT_PRICE_NAME, words } from "./detect";
import type { Column, Group, Mapping, SalesRecord, Summary } from "./types";

const DAY = 86_400_000;
export const BLANK = "Not filled in";

export function buildRecords(rows: string[][], mapping: Mapping, fallbackDayFirst = true, chosen: boolean | null = null) {
  const found = mapping.date === null ? null : dateOrder(rows.map((r) => r[mapping.date!]), fallbackDayFirst);
  // The visitor's choice wins over the guess.
  const order = found && chosen !== null ? { ...found, dayFirst: chosen } : found;
  const currencies = new Set<string>();
  let badDates = 0;
  let badNumbers = 0;

  const cell = (row: string[], i: number | null) => (i === null ? "" : row[i].trim());
  const number = (row: string[], i: number | null) => {
    const text = cell(row, i);
    const value = text ? parseNumber(text) : null;
    if (text && value === null) badNumbers++;
    return value;
  };

  const records: SalesRecord[] = rows.map((row) => {
    const text = cell(row, mapping.date);
    const date = text ? parseDate(text, order!.dayFirst) : null;
    if (text && date === null) badDates++;
    const quantity = number(row, mapping.quantity);
    const moneyColumn = mapping.calculated ? mapping.price : mapping.sales;
    const money = number(row, moneyColumn);
    if (money !== null) currencies.add(currencyOf(cell(row, moneyColumn)));
    const sales = !mapping.calculated ? money : money === null || quantity === null ? null : money * quantity;
    return {
      date,
      sales,
      quantity,
      product: cell(row, mapping.product),
      category: cell(row, mapping.category),
      region: cell(row, mapping.region),
      order: cell(row, mapping.order),
    };
  });

  currencies.delete("");
  return {
    records,
    dateOrder: order,
    badDates,
    badNumbers,
    currency: currencies.size === 1 ? [...currencies][0] : "",
    mixedCurrency: currencies.size > 1,
  };
}

export function groupTotals(records: SalesRecord[], key: "product" | "category" | "region"): Group[] {
  const totals = new Map<string, number>();
  for (const r of records) {
    if (r.sales === null) continue;
    const name = r[key] || BLANK;
    totals.set(name, (totals.get(name) ?? 0) + r.sales);
  }
  return [...totals].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
}

function bucket(time: number, unit: "day" | "week" | "month"): number {
  const date = new Date(time);
  if (unit === "month") return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  return unit === "week" ? time - ((date.getUTCDay() + 6) % 7) * DAY : time; // weeks start on Monday
}

function next(start: number, unit: "day" | "week" | "month"): number {
  if (unit !== "month") return start + (unit === "week" ? 7 : 1) * DAY;
  const date = new Date(start);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
}

/** Totals per day, week or month, including empty ones so the line does not skip gaps. */
export function timeSeries(records: SalesRecord[]): Summary["series"] {
  const dated = records.filter((r) => r.date !== null && r.sales !== null);
  if (dated.length === 0) return null;
  const [first, last] = dated.reduce(([a, b], r) => [Math.min(a, r.date!), Math.max(b, r.date!)], [Infinity, -Infinity]);
  const days = (last - first) / DAY;
  const unit = days <= 62 ? "day" : days <= 366 ? "week" : "month";

  const totals = new Map<number, number>();
  for (const r of dated) {
    const start = bucket(r.date!, unit);
    totals.set(start, (totals.get(start) ?? 0) + r.sales!);
  }
  const points = [];
  for (let start = bucket(first, unit); start <= last; start = next(start, unit))
    points.push({ start, total: totals.get(start) ?? 0 });
  return { unit, points };
}

export function summarise(records: SalesRecord[], mapping: Mapping): Summary {
  const priced = records.filter((r) => r.sales !== null);
  const totalSales = priced.length ? priced.reduce((sum, r) => sum + r.sales!, 0) : null;
  const orders = mapping.order === null ? null : new Set(priced.map((r) => r.order).filter(Boolean)).size || null;
  const count = orders ?? priced.length;
  const byCategory = mapping.category === null ? [] : groupTotals(records, "category");
  const products = mapping.product === null ? [] : groupTotals(records, "product");
  const best = byCategory[0] ? ("category" as const) : ("product" as const);
  const leader = (byCategory[0] ? byCategory : products).find((g) => g.name !== BLANK);

  return {
    records: records.length,
    totalSales,
    priced: priced.length,
    orders,
    average: totalSales === null || count === 0 ? null : totalSales / count,
    top: leader ? { kind: best, name: leader.name } : null,
    series: timeSeries(records),
    topItems: products.slice(0, 10),
    byCategory,
    byRegion: mapping.region === null ? [] : groupTotals(records, "region"),
  };
}

/** For files without a date or sales column. Unit prices and ids are never summed. */
export function generalSummary(columns: Column[], rows: string[][]) {
  const common = columns.flatMap((column, i) => {
    if (column.type !== "category") return [];
    const counts = new Map<string, number>();
    for (const row of rows) {
      const name = row[i].trim();
      if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    const values = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
    return [{ column: column.name, values: values.slice(0, 5) }];
  });
  const totals = columns.flatMap((column, i) => {
    const summable = column.type === "quantity" || column.type === "money";
    if (!summable || UNIT_PRICE_NAME.test(words(column.name))) return [];
    return [{ column: column.name, total: rows.reduce((sum, row) => sum + (parseNumber(row[i]) ?? 0), 0) }];
  });
  return { records: rows.length, columns: columns.length, common, totals };
}
