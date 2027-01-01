import { expect, test } from "vitest";
import * as XLSX from "xlsx";
import { NO_FILTERS, Session } from "../../src/app/session";
import { openWorkbook } from "../../src/data/xlsx";
import { columnPicker, notes, toMapping } from "../../src/render/upload";

function workbook() {
  const sheet = XLSX.utils.aoa_to_sheet([
    ["Date", "Item", "Amount", "Code"],
    [46115, "Rice", 100, 12],
    [46116, "Soap", 50, 7],
    [46116, "Soap", 50, 7],
  ]);
  for (const r of [2, 3, 4]) {
    sheet[`A${r}`].z = "dd/mm/yyyy";
    sheet[`C${r}`].z = "[$₹-4009]#,##0";
    sheet[`D${r}`].z = "0000";
  }
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Sales");
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["a"], [1]]), "Other");
  return new Uint8Array(XLSX.write(book, { type: "array", bookType: "xlsx" }));
}

test("reads sheets, real dates, currency formats and zero-led codes", () => {
  const book = openWorkbook(workbook());
  expect(book.names).toEqual(["Sales", "Other"]);
  expect(book.read("Sales").rows[0]).toEqual(["2026-04-03", "Rice", "₹100", "0012"]);
});

test("names locked and broken files", () => {
  expect(() => openWorkbook(new Uint8Array([0xd0, 0xcf]))).toThrow("password");
  expect(() => openWorkbook(new Uint8Array([1, 2, 3]))).toThrow("corrupt");
});

test("cleaning note and column choices change the figures", () => {
  const session = new Session(openWorkbook(workbook()).read("Sales"));
  let view = session.view(NO_FILTERS);
  expect(view.summary.totalSales).toBe(150);
  expect(view.symbol).toBe("₹");
  expect(notes(view)).toContain("1 repeated row was removed.");
  session.update({ keepDuplicates: true });
  expect(session.view(NO_FILTERS).summary.totalSales).toBe(200);

  const names = view.columns.map((c) => c.name);
  expect(columnPicker(view)).toContain('<option value="Amount" selected>');
  session.update({ mapping: toMapping({ sales: "" }, names) });
  view = session.view(NO_FILTERS);
  expect(view.general?.records).toBe(3);
});
