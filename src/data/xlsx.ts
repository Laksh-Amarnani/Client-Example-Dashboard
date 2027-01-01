import * as XLSX from "xlsx";
import { currencyOf } from "./clean";
import { MAX_ROWS, ReadError, toDataset } from "./read";

const pad = (n: number) => String(n).padStart(2, "0");

/** Cell as text, in forms the cleaner reads without guessing. */
function text(cell: XLSX.CellObject | undefined, date1904: boolean): string {
  if (!cell || cell.t === "e" || cell.v === undefined) return "";
  if (cell.t !== "n") return String(cell.v);
  const format = String(cell.z ?? "General");
  if (format !== "General" && XLSX.SSF.is_date(format)) {
    const d = XLSX.SSF.parse_date_code(cell.v as number, { date1904 });
    return `${d.y}-${pad(d.m)}-${pad(d.d)}`;
  }
  if (/^0+$/.test(format)) return cell.w ?? String(cell.v); // keeps leading zeros in codes
  // "[$₹-4009]" is how Excel stores a currency; the bare "$" there is not dollars.
  return currencyOf(format.replace(/\[\$([^\-\]]*)[^\]]*\]/g, "$1")) + String(cell.v);
}

export function openWorkbook(bytes: Uint8Array) {
  // A locked .xlsx is wrapped in the old Office container.
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new ReadError("password");
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new ReadError("corrupt");
  let book: XLSX.WorkBook;
  try {
    book = XLSX.read(bytes, { type: "array", cellNF: true, sheetRows: MAX_ROWS + 2 });
  } catch (error) {
    throw new ReadError(/password|encrypt/i.test(String(error)) ? "password" : "corrupt");
  }
  const names = book.SheetNames.filter((name) => book.Sheets[name]?.["!ref"]);
  if (names.length === 0) throw new ReadError("empty");
  const date1904 = !!book.Workbook?.WBProps?.date1904;

  return {
    names,
    read(name: string) {
      const sheet = book.Sheets[name];
      const range = XLSX.utils.decode_range(sheet["!ref"]!);
      if (range.e.r - range.s.r > MAX_ROWS) throw new ReadError("rows");
      const table: string[][] = [];
      for (let r = range.s.r; r <= range.e.r; r++) {
        const row: string[] = [];
        for (let c = range.s.c; c <= range.e.c; c++) row.push(text(sheet[XLSX.utils.encode_cell({ r, c })], date1904));
        table.push(row);
      }
      return toDataset(table);
    },
  };
}
