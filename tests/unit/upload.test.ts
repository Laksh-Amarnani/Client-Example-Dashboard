import { expect, test } from "vitest";
import { checkFile, MAX_BYTES } from "../../src/app/upload";

test("accepts only sensible files", () => {
  expect(checkFile({ name: "a.CSV", size: 10 })).toBeNull();
  expect(checkFile({ name: "a.pdf", size: 10 })).toBe("type");
  expect(checkFile({ name: "a.csv", size: 0 })).toBe("empty");
  expect(checkFile({ name: "a.csv", size: MAX_BYTES + 1 })).toBe("size");
});
