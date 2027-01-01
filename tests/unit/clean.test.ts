import { expect, test } from "vitest";
import { cleanRows, currencyOf, dateOrder, parseDate, parseNumber } from "../../src/data/clean";
import { readCsv } from "../../src/data/read";
import messy from "../fixtures/messy.csv?raw";

test.each([
  ["₹1,23,456.78", 123456.78],
  ["$123,456.78", 123456.78],
  ["(1,000)", -1000],
  ["-$5", -5],
  ["Rs. 200", 200],
  ["1.2e3", 1200],
  ["12,50", null],
  ["1.234,56", null],
  ["abc", null],
  ["", null],
])("reads %s as %s", (text, value) => {
  expect(parseNumber(text)).toBe(value);
});

test("finds the currency", () => {
  expect([currencyOf("Rs 5"), currencyOf("$5"), currencyOf("5")]).toEqual(["₹", "$", ""]);
});

test("reads common date shapes and rejects impossible ones", () => {
  const april3 = Date.UTC(2026, 3, 3);
  for (const text of ["2026-04-03", "03/04/2026", "3-Apr-26", "April 3, 2026", "2026-04-03 10:15"])
    expect(parseDate(text, true)).toBe(april3);
  expect(parseDate("03/04/2026", false)).toBe(Date.UTC(2026, 2, 4));
  expect(parseDate("31/02/2026", true)).toBeNull();
  expect(parseDate("42420", true)).toBeNull();
});

test("decides day or month first for the column", () => {
  expect(dateOrder(["03/04/2026"], true)).toEqual({ dayFirst: true, ambiguous: true });
  expect(dateOrder(["03/04/2026", "04/13/2026"], true)).toEqual({ dayFirst: false, ambiguous: false });
});

test("drops blank, total and duplicate rows and counts them", () => {
  const { rows } = readCsv(messy);
  const cleaned = cleanRows(rows);
  expect(cleaned.report).toEqual({ blankRows: 1, totalRows: 1, duplicates: 1 });
  expect(cleaned.rows).toHaveLength(5);
  expect(cleanRows(rows, true).rows).toHaveLength(6);
});
