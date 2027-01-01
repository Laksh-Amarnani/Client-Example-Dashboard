import { expect, test } from "vitest";
import { brand } from "../../src/brand.config";
import { brandCss } from "../../src/render/brand";
import { formats } from "../../src/render/format";

test("accepts the configured colour and rejects pale or invalid ones", () => {
  expect(brandCss(brand.mainColor)).toContain(brand.mainColor);
  expect(() => brandCss("#ffee88")).toThrow("too pale");
  expect(() => brandCss("blue")).toThrow("must look like");
});

test("formats money by file symbol, config and locale", () => {
  expect(formats("en-US", "USD").money(1234567)).toBe("$1,234,567");
  expect(formats("en-IN", "INR").money(1234567)).toBe("₹12,34,567");
  expect(formats("en-US", "USD", "₹").money(5)).toBe("₹5");
  expect(formats("en-US", "USD", null).money(5000)).toBe("5,000");
});
