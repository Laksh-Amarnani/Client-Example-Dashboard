import { expect, test } from "vitest";
import { MAX_ROWS, readCsv } from "../../src/data/read";

test("keeps quoted commas and names blank or repeated headings", () => {
  const data = readCsv('a,,a\n"1,5",2,3,4\n');
  expect(data.columns).toEqual(["a", "Column 2", "a (2)", "Column 4"]);
  expect(data.rows).toEqual([["1,5", "2", "3", "4"]]);
});

test("falls back to the Windows encoding", () => {
  const bytes = new Uint8Array([0x6e, 0x0a, 0x43, 0x61, 0x66, 0xe9]);
  expect(readCsv(bytes).rows[0][0]).toBe("Café");
});

test("rejects empty, header only, binary and oversized files", () => {
  const code = (input: string) => {
    try {
      readCsv(input);
    } catch (e) {
      return (e as { code: string }).code;
    }
  };
  expect(code("")).toBe("empty");
  expect(code("a,b\n")).toBe("empty");
  expect(code("PK\0\0")).toBe("corrupt");
  expect(code("a\n" + "1\n".repeat(MAX_ROWS + 1))).toBe("rows");
});
