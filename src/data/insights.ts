import { BLANK, groupTotals } from "./aggregate";
import type { Group, SalesRecord } from "./types";

const DAY = 86_400_000;
const monthName = (time: number) =>
  new Date(time).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/** "<1%" rather than "0%" for a share that exists. */
export function percent(part: number, total: number): string {
  const rounded = Math.round((part / total) * 100);
  return rounded === 0 && part > 0 ? "<1%" : `${rounded}%`;
}

function monthTotals(records: SalesRecord[]) {
  const totals = new Map<number, number>();
  let first = Infinity;
  let last = -Infinity;
  for (const r of records) {
    if (r.date === null || r.sales === null) continue;
    const date = new Date(r.date);
    const month = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
    totals.set(month, (totals.get(month) ?? 0) + r.sales);
    first = Math.min(first, r.date);
    last = Math.max(last, r.date);
  }
  return { months: [...totals].sort((a, b) => a[0] - b[0]), first, last };
}

/** Up to five sentences; a rule the data cannot support says nothing. */
export function insights(records: SalesRecord[], money = (n: number) => Math.round(n).toLocaleString("en-US")): string[] {
  const out: string[] = [];
  const total = records.reduce((sum, r) => sum + (r.sales ?? 0), 0);
  const { months, first, last } = monthTotals(records);

  if (months.length >= 2) {
    const [month, sales] = months.reduce((a, b) => (b[1] > a[1] ? b : a));
    out.push(`Your best month was ${monthName(month)}, with sales of ${money(sales)}.`);
  }

  const share = (key: "product" | "category" | "region", text: (g: Group, share: string) => string) => {
    const groups = groupTotals(records, key);
    const top = groups.find((g) => g.name !== BLANK);
    // Shares mislead when there is only one group or returns outweigh sales.
    if (top && groups.length > 1 && total > 0 && groups.every((g) => g.total >= 0))
      out.push(text(top, percent(top.total, total)));
  };
  share("product", (g, p) => `${g.name} is your top item, with ${p} of sales.`);
  share("category", (g, p) => `${g.name} is your largest category, with ${p} of sales.`);
  share("region", (g, p) => `${g.name} brings in the most sales, with ${p} of the total.`);

  // A month counts only if the data covers it from its first day to its last.
  const complete = months.slice(
    new Date(first).getUTCDate() === 1 ? 0 : 1,
    new Date(last + DAY).getUTCDate() === 1 ? undefined : -1,
  );
  if (complete.length >= 2) {
    const [[before, was], [month, now]] = complete.slice(-2);
    const consecutive = new Date(before).getUTCMonth() === (new Date(month).getUTCMonth() + 11) % 12;
    if (consecutive && month - before < 32 * DAY && was > 0) {
      const change = Math.round(((now - was) / was) * 100);
      // Only a month with no sales at all is "100% lower".
      const size = change <= -100 && now !== 0 ? "more than 99%" : `${Math.abs(change)}%`;
      const moved = change === 0 ? "were about the same as" : `were ${size} ${change > 0 ? "higher" : "lower"} than`;
      out.push(`Sales in ${monthName(month)} ${moved} in ${monthName(before)}.`);
    }
  }
  return out;
}
