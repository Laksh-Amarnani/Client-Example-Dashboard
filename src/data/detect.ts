import { parseDate, parseNumber, currencyOf } from "./clean";
import type { Column, ColumnType, Mapping } from "./types";

// "OrderID", "Order_Id" and "order id" all become "order id".
export const words = (name: string) =>
  name.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const ID_NAME =
  /\b(id|code|phone|mobile|pin|pincode|zip|postal|postcode)\b|\b(invoice|order|bill|receipt|contact|serial|sr|s|row|account) (no|number|num)\b/;
const QUANTITY_NAME = /\b(qty|quantity|units|pcs|pieces|nos|sold)\b/;
const MONEY_NAME = /\b(sales?|amount|amt|revenue|total|value|price|rate|mrp|cost|profit|turnover|net|gross)\b/;
export const UNIT_PRICE_NAME = /\b(price|rate|mrp|cost)\b/;

const share = (values: string[], test: (v: string) => boolean) => values.filter(test).length / values.length;

function typeOf(name: string, values: string[], distinct: number): ColumnType {
  const title = words(name);
  if (ID_NAME.test(title)) return "id";
  if (values.length === 0) return "text";
  if (share(values, (v) => parseDate(v, true) !== null || parseDate(v, false) !== null) >= 0.8) return "date";
  if (share(values, (v) => parseNumber(v) !== null) >= 0.8) {
    // Quantity before money, so "Total Qty" is a count.
    if (QUANTITY_NAME.test(title) && !UNIT_PRICE_NAME.test(title)) return "quantity";
    if (MONEY_NAME.test(title) || values.some((v) => currencyOf(v))) return "money";
    const digits = values.every((v) => /^\d+$/.test(v));
    const leadingZero = values.some((v) => /^0\d+$/.test(v));
    const fixedLength = values[0].length >= 8 && values.every((v) => v.length === values[0].length);
    return digits && (leadingZero || fixedLength) ? "id" : "number";
  }
  return distinct <= 50 || distinct / values.length < 0.05 ? "category" : "text";
}

export function detectColumns(columns: string[], rows: string[][]): Column[] {
  return columns.map((name, i) => {
    const values = rows.map((r) => r[i].trim()).filter(Boolean);
    const distinct = new Set(values).size;
    return { name, type: typeOf(name, values, distinct), blanks: rows.length - values.length, distinct };
  });
}

export function guessMapping(columns: Column[]): Mapping {
  const names = columns.map((c) => words(c.name));
  const used = new Set<number>();
  // First column matching the earliest pattern, among the allowed types.
  const pick = (types: ColumnType[] | null, patterns: RegExp[], skip?: RegExp): number | null => {
    for (const pattern of patterns) {
      const i = columns.findIndex(
        (c, j) => !used.has(j) && (!types || types.includes(c.type)) && pattern.test(names[j]) && !skip?.test(names[j]),
      );
      if (i >= 0) {
        used.add(i);
        return i;
      }
    }
    return null;
  };
  const ANY = /.*/;
  const PEOPLE = /\b(customer|client|buyer|email|address)\b/;
  const textual: ColumnType[] = ["text", "category"];

  const date = pick(["date"], [/order/, /invoice|bill|sale/, /date/, ANY]);
  const notSales = new RegExp(`${UNIT_PRICE_NAME.source}|\\b(profit|discount|tax)\\b`);
  const sales = pick(["money"], [/\bsales?\b/, /revenue/, /amount|amt/, /total/, /value|turnover|net|gross/, ANY], notSales);
  const quantity = pick(["quantity"], [ANY]);
  const price = pick(["money"], [UNIT_PRICE_NAME], /\b(total|cost)\b/);
  const order = pick(null, [/\b(order|invoice|bill|receipt) (id|no|number|num)\b/]);
  const region =
    pick(textual, [/region/, /zone|territory/, /state/, /city|area/, /branch|store|location/]);
  const category = pick(textual, [/^category$/, /category/, /department|group/, /\btype\b/]);
  let product = pick(textual, [/product/, /item/, /description|article|goods|sku/], PEOPLE);
  // No telling heading: the most varied text column, if another is left to be the category.
  const spare = columns
    .map((c, i) => ({ ...c, i }))
    .filter((c) => textual.includes(c.type) && !used.has(c.i) && !PEOPLE.test(names[c.i]))
    .sort((a, b) => b.distinct - a.distinct);
  if (product === null && spare.length && (spare[0].type === "text" || spare.length > (category === null ? 1 : 0))) {
    product = spare[0].i;
    used.add(product);
  }

  return {
    date,
    sales,
    quantity,
    price,
    product,
    category: category ?? pick(["category"], [ANY], PEOPLE),
    region,
    order,
    calculated: sales === null && price !== null && quantity !== null,
  };
}
