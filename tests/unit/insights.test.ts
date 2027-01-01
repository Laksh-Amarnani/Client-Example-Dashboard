import { expect, test } from "vitest";
import { insights } from "../../src/data/insights";

const sale = (month: number, day: number, sales: number, product = "A") => ({
  date: Date.UTC(2026, month - 1, day),
  sales,
  quantity: null,
  product,
  category: "",
  region: "",
  order: "",
});

test("compares only complete months", () => {
  const text = insights([sale(1, 31, 100), sale(2, 28, 150, "B"), sale(3, 5, 1)]);
  expect(text).toContain("Sales in February 2026 were 50% higher than in January 2026.");
  expect(text).toContain("B is your top item, with 60% of sales.");
});

test("says nothing it cannot support", () => {
  expect(insights([])).toEqual([]);
  expect(insights([sale(1, 5, 10)])).toEqual([]);
});
