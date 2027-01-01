import { BLANK, groupTotals } from "./aggregate";
import type { Group, SalesRecord } from "./types";

const DAY = 86_400_000;
const monthName = (time: number) =>
  new Date(time).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

function monthTotals(records: SalesRecord[]) {
  const totals = new Map<number, number>();
  let last = -Infinity;
  for (const r of records) {
    if (r.date === null || r.sales === null) continue;
    const date = new Date(r.date);
    const month = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
    totals.set(month, (totals.get(month) ?? 0) + r.sales);
    last = Math.max(last, r.date);
  }
  return { months: [...totals].sort((a, b) => a[0] - b[0]), last };
}

/** Up to five sentences; a rule the data cannot support says nothing. */
export function insights(records: SalesRecord[], money = (n: number) => Math.round(n).toLocaleString("en-US")): string[] {
  const out: string[] = [];
  const total = records.reduce((sum, r) => sum + (r.sales ?? 0), 0);
  const { months, last } = monthTotals(records);

  if (months.length >= 2) {
    const [month, sales] = months.reduce((a, b) => (b[1] > a[1] ? b : a));
    out.push(`Your best month was ${monthName(month)}, with sales of ${money(sales)}.`);
  }

  const share = (key: "product" | "category" | "region", text: (g: Group, percent: number) => string) => {
    const groups = groupTotals(records, key);
    const top = groups.find((g) => g.name !== BLANK);
    // Shares mislead when there is only one group or returns outweigh sales.
    if (top && groups.length > 1 && total > 0 && groups.every((g) => g.total >= 0))
      out.push(text(top, Math.round((top.total / total) * 100)));
  };
  share("product", (g, p) => `${g.name} is your top item, with ${p}% of sales.`);
  share("category", (g, p) => `${g.name} is your largest category, with ${p}% of sales.`);
  share("region", (g, p) => `${g.name} brings in the most sales, with ${p}% of the total.`);

  // The latest month is left out unless the data runs to its last day.
  const complete = new Date(last + DAY).getUTCDate() === 1 ? months : months.slice(0, -1);
  if (complete.length >= 2) {
    const [[before, was], [month, now]] = complete.slice(-2);
    const consecutive = new Date(before).getUTCMonth() === (new Date(month).getUTCMonth() + 11) % 12;
    if (consecutive && month - before < 32 * DAY && was > 0) {
      const change = Math.round(((now - was) / was) * 100);
      const moved = change === 0 ? "were about the same as" : `were ${Math.abs(change)}% ${change > 0 ? "higher" : "lower"} than`;
      out.push(`Sales in ${monthName(month)} ${moved} in ${monthName(before)}.`);
    }
  }
  return out;
}
