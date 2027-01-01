import { expect, test } from "vitest";
import headers from "../../public/_headers?raw";

test("host headers block all outgoing data requests", () => {
  expect(headers).toContain("connect-src 'none'");
});
