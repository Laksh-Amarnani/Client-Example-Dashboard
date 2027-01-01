import { expect, test } from "vitest";
import { buildRecords, generalSummary, summarise, timeSeries } from "../../src/data/aggregate";
import { cleanRows } from "../../src/data/clean";
import { detectColumns, guessMapping } from "../../src/data/detect";
import { readCsv } from "../../src/data/read";
import { formats } from "../../src/render/format";
import expectedText from "../fixtures/expected-totals.json?raw";
import messy from "../fixtures/messy.csv?raw";
import noDates from "../fixtures/no-dates.csv?raw";
import train from "../../train.csv?raw";

const analyse = (text: string) => {
  const data = readCsv(text);
  const { rows } = cleanRows(data.rows);
  const columns = detectColumns(data.columns, rows);
  const mapping = guessMapping(columns);
  const built = buildRecords(rows, mapping);
  return { columns, rows, mapping, built, summary: summarise(built.records, mapping) };
};

test("matches the independent totals for the sample", () => {
  const expected = JSON.parse(expectedText);
  const { summary } = analyse(train);
  expect(summary.records).toBe(expected.rows);
  expect(summary.orders).toBe(expected.orders);
  expect(summary.totalSales).toBeCloseTo(expected.totalSales, 2);
  for (const [groups, want] of [
    [summary.byCategory, expected.byCategory],
    [summary.byRegion, expected.byRegion],
  ]) {
    expect(groups).toHaveLength(Object.keys(want).length);
    for (const g of groups) expect(g.total).toBeCloseTo(want[g.name], 2);
  }
  expect(summary.series?.unit).toBe("month");
  expect(summary.topItems).toHaveLength(10);
});

test("totals the messy file by hand-checked figures", () => {
  const { built, summary } = analyse(messy);
  // 123456.50 + 200 - 50 + 100; the blank amount and the bad date are reported, not guessed.
  expect(summary.totalSales).toBeCloseTo(123706.5, 2);
  expect(built.badDates).toBe(1);
  expect(built.currency).toBe("₹");
});

test("leaves blank amounts out of the count and average", () => {
  const { summary } = analyse("Order ID,Product,Sales\nA,x,10\nB,y,\nC,z,20");
  expect([summary.orders, summary.priced, summary.average]).toEqual([2, 2, 15]);
});

test("groups rupees the Indian way", () => {
  expect(formats("en-US", "USD", "₹").money(124300)).toBe("₹1,24,300");
});

test("works without dates and multiplies price by quantity", () => {
  const { summary, mapping, columns, rows } = analyse(noDates);
  expect(mapping.calculated).toBe(true);
  expect(summary.totalSales).toBe(550);
  expect(summary.series).toBeNull();
  expect(summary.byRegion).toEqual([]);
  expect(generalSummary(columns, rows).totals).toEqual([{ column: "Quantity", total: 6 }]);
});

test("buckets by day or week and keeps empty ones", () => {
  const at = (day: number) => ({ date: Date.UTC(2026, 0, day), sales: 1 }) as never;
  expect(timeSeries([at(1), at(3)])?.points.map((p) => p.total)).toEqual([1, 0, 1]);
  expect(timeSeries([at(1), at(100)])?.unit).toBe("week");
});

test("reports how long 50,000 rows take", () => {
  const rows = Array.from({ length: 50_000 }, (_, i) => `${(i % 28) + 1}/03/2026,ORD-${i},Item ${i % 500},${i % 900}`);
  const start = performance.now();
  const { summary } = analyse(["Order Date,Order ID,Product,Sales", ...rows].join("\n"));
  console.log(`50,000 rows analysed in ${Math.round(performance.now() - start)} ms`);
  expect(summary.records).toBe(50_000);
});
