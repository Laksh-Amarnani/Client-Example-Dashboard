import type { View } from "../app/session";
import type { Mapping } from "../data/types";
import { choices, esc } from "./view";

const ROLES = {
  date: "Date",
  sales: "Sales amount",
  quantity: "Quantity",
  price: "Price each",
  product: "Item",
  category: "Category",
  region: "Region",
  order: "Order number",
} as const;
const CALCULATED = "Price × Quantity";

export function columnPicker({ columns, mapping }: View): string {
  return (Object.keys(ROLES) as (keyof typeof ROLES)[])
    .map((role) => {
      const names = columns.map((c) => c.name);
      let selected = mapping[role] === null ? "" : names[mapping[role]!];
      if (role === "sales" && mapping.price !== null && mapping.quantity !== null) names.push(CALCULATED);
      if (role === "sales" && mapping.calculated) selected = CALCULATED;
      return `<label>${ROLES[role]}<select name="${role}">${choices("None", names, selected)}</select></label>`;
    })
    .join("");
}

/** Turns the dropdown values (heading names) back into column positions. */
export function toMapping(values: Record<string, string>, columns: string[]): Mapping {
  const at = (role: string) => (columns.indexOf(values[role]) < 0 ? null : columns.indexOf(values[role]));
  const mapping = Object.fromEntries(Object.keys(ROLES).map((role) => [role, at(role)])) as unknown as Mapping;
  mapping.calculated = values.sales === CALCULATED && mapping.price !== null && mapping.quantity !== null;
  return mapping;
}

export function notes(view: View): string {
  const { report, dateOrder, mapping, symbol } = view;
  const count = (n: number, one: string, many: string) => (n ? `${n.toLocaleString()} ${n === 1 ? one : many}` : "");
  const lines = [
    count(report.blankRows, "blank row was removed.", "blank rows were removed."),
    count(report.totalRows, "total row was left out, so nothing is counted twice.", "total rows were left out, so nothing is counted twice."),
    count(
      report.duplicates,
      `repeated row was ${view.keepDuplicates ? "found and kept." : "removed."}`,
      `repeated rows were ${view.keepDuplicates ? "found and kept." : "removed."}`,
    ),
    count(
      report.noAmount,
      "row with a blank or unreadable amount was left out of the order count and average.",
      "rows with a blank or unreadable amount were left out of the order count and average.",
    ),
    count(report.badDates, "date could not be read.", "dates could not be read."),
    count(report.badNumbers, "amount could not be read.", "amounts could not be read."),
    dateOrder?.ambiguous ? `Dates like 03/04 were read with the ${dateOrder.dayFirst ? "day" : "month"} first.` : "",
    mapping.calculated ? "Sales were calculated as price × quantity." : "",
    symbol === null ? "This file mixes currencies, so totals add different kinds of money." : "",
  ].filter(Boolean);
  return (lines.length ? lines : ["Nothing needed cleaning."]).map((line) => `<li>${esc(line)}</li>`).join("");
}
