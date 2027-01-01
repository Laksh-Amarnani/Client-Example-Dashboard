import { expect, test } from "vitest";
import { sample } from "../../build/plugin";
import { NO_FILTERS, Session } from "../../src/app/session";
import { toCsv } from "../../src/data/export";
import { readCsv } from "../../src/data/read";
import { formats } from "../../src/render/format";
import * as render from "../../src/render/view";
import expectedText from "../fixtures/expected-totals.json?raw";

const expected = JSON.parse(expectedText);
const session = new Session(sample(), true);

test("the shipped sample keeps every row and matches the totals", () => {
  const view = session.view(NO_FILTERS);
  expect(view.summary.records).toBe(expected.rows);
  expect(view.summary.totalSales).toBeCloseTo(expected.totalSales, 2);
  expect(sample().columns).not.toContain("Customer Name");
});

test("the demo dates run from 2022 to December 2025", () => {
  const { options, summary } = session.view(NO_FILTERS);
  expect([options.minDate.slice(0, 4), options.maxDate.slice(0, 7)]).toEqual(["2022", "2025-12"]);
  expect(summary.series?.points).toHaveLength(48);
  const years = new Set(sample().rows.map((row) => row[0].split("-")[1]));
  expect([...years].sort()).toEqual(["2022", "2023", "2024", "2025"]);
});

test("filters drive the figures; search drives the table", () => {
  const view = session.view({ ...NO_FILTERS, region: "West" });
  expect(view.summary.totalSales).toBeCloseTo(expected.byRegion.West, 2);
  const searched = session.view({ ...NO_FILTERS, search: "stapler", page: 99 });
  expect(searched.summary.records).toBe(expected.rows);
  expect(searched.table.total).toBeLessThan(expected.rows);
  expect(searched.table.page).toBe(searched.table.pages);
  expect(session.view({ ...NO_FILTERS, from: "2030-01-01" }).summary.records).toBe(0);
});

test("neutralises formulas in the download but not negative numbers", () => {
  const out = toCsv(["a", "b", "c"], [["=1+1", "-5", 'say "hi", @x']]);
  expect(out).toContain(`'=1+1,-5,"say ""hi"", @x"`);
});

test("labels the chart with three or four round values", () => {
  expect(render.scale(0, 117938)).toEqual([0, 50000, 100000, 150000]);
  expect(render.scale(-40, 90)).toEqual([-50, 0, 50, 100]);
  for (const [low, high] of [[0, 0], [0, 1], [0, 7], [0, 123456789], [-5, 0], [-900, 20]]) {
    const ticks = render.scale(low, high);
    expect(ticks.length).toBeGreaterThanOrEqual(3);
    expect(ticks.length).toBeLessThanOrEqual(4);
    expect(ticks[0]).toBeLessThanOrEqual(low);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(high);
  }
});

test("escapes file text before it reaches the page", () => {
  const view = new Session(readCsv('Product,Sales\n"<img src=x onerror=alert(1)>",5\nb,2')).view(NO_FILTERS);
  const f = formats("en-US", "USD");
  const html = render.cards(view, f) + render.charts(view, f) + render.table(view);
  expect(html).not.toContain("<img");
  expect(html).toContain("&#60;img");
});
