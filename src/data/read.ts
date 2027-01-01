import Papa from "papaparse";
import type { Dataset } from "./types";

export const MAX_ROWS = 200_000;

export class ReadError extends Error {
  constructor(public code: "empty" | "rows" | "corrupt" | "password") {
    super(code);
  }
}

export function decode(bytes: ArrayBuffer | Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function readCsv(input: string | ArrayBuffer | Uint8Array): Dataset {
  const text = (typeof input === "string" ? input : decode(input))
    .replace(/^\uFEFF/, "")
    .replace(/[\r\n]+$/, "");
  if (text.includes("\0")) throw new ReadError("corrupt");

  const { data, errors } = Papa.parse<string[]>(text, { skipEmptyLines: false });
  if (errors.some((e) => e.code === "MissingQuotes")) throw new ReadError("corrupt");

  return toDataset(data);
}

/** First row is the headings; shared by CSV and Excel. */
export function toDataset([header = [], ...rows]: string[][]): Dataset {
  while (rows.length && rows[rows.length - 1].every((c) => !c)) rows.pop();
  if (rows.length === 0) throw new ReadError("empty");
  if (rows.length > MAX_ROWS) throw new ReadError("rows");

  const width = rows.reduce((max, row) => Math.max(max, row.length), header.length);
  for (const row of rows) while (row.length < width) row.push("");
  return { columns: uniqueNames(header, width), rows };
}

export function uniqueNames(header: string[], width: number): string[] {
  const seen = new Set<string>();
  return Array.from({ length: width }, (_, i) => {
    const base = header[i]?.trim() || `Column ${i + 1}`;
    let name = base;
    for (let n = 2; seen.has(name.toLowerCase()); n++) name = `${base} (${n})`;
    seen.add(name.toLowerCase());
    return name;
  });
}
