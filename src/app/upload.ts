export const MAX_BYTES = 20 * 1024 * 1024;

export const MESSAGES: Record<string, string> = {
  type: "Please choose a CSV or Excel (.xlsx) file.",
  size: "This file is larger than 20 MB. Try a shorter date range.",
  rows: "This file has more than 200,000 rows. Try splitting it into smaller files.",
  empty: "This file has no rows under its headings. The first row should hold headings, with data below.",
  corrupt: "This file could not be opened. Save it again and retry.",
  password: "This file is locked with a password. Remove the password and retry.",
  unknown: "Something went wrong with this file. Try saving it as CSV.",
};

export function checkFile(file: { name: string; size: number }): "type" | "size" | "empty" | null {
  if (!/\.(csv|xlsx)$/i.test(file.name)) return "type";
  if (file.size === 0) return "empty";
  return file.size > MAX_BYTES ? "size" : null;
}
