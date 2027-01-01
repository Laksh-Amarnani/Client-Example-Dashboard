import { expect, test } from "vitest";
import { insights, percent } from "../../src/data/insights";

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
  const text = insights([sale(1, 1, 100), sale(2, 28, 150, "B"), sale(3, 5, 1)]);
  expect(text).toContain("Sales in February 2026 were 50% higher than in January 2026.");
  expect(text).toContain("B is your top item, with 60% of sales.");
});

test("does not overstate", () => {
  expect(percent(1, 1000)).toBe("<1%");
  expect(percent(0, 1000)).toBe("0%");
  expect(insights([sale(1, 1, 1000), sale(2, 28, 1)])).toContain("Sales in February 2026 were more than 99% lower than in January 2026.");
  // January starts part-way through, so there is nothing to compare February with.
  expect(insights([sale(1, 20, 100), sale(2, 28, 150)]).join()).not.toContain("higher than");
});

test("says nothing it cannot support", () => {
  expect(insights([])).toEqual([]);
  expect(insights([sale(1, 5, 10)])).toEqual([]);
});
