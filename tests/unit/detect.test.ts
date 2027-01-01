import { expect, test } from "vitest";
import { detectColumns, guessMapping } from "../../src/data/detect";
import { readCsv } from "../../src/data/read";
import odd from "../fixtures/odd-names.csv?raw";
import train from "../../train.csv?raw";

const analyse = (text: string) => {
  const data = readCsv(text);
  const columns = detectColumns(data.columns, data.rows);
  const mapping = guessMapping(columns);
  const named = Object.fromEntries(
    Object.entries(mapping).map(([role, i]) => [role, typeof i === "number" ? data.columns[i] : i]),
  );
  const types = Object.fromEntries(columns.map((c) => [c.name, c.type]));
  return { named, types };
};

test("guesses every role in the sample", () => {
  const { named, types } = analyse(train);
  expect(named).toMatchObject({
    date: "Order Date",
    sales: "Sales",
    product: "Product Name",
    category: "Category",
    region: "Region",
    order: "Order ID",
    quantity: null,
    calculated: false,
  });
  expect([types["Row ID"], types["Postal Code"]]).toEqual(["id", "id"]);
});

test("handles unusual names without summing ids or unit prices", () => {
  const { named, types } = analyse(odd);
  expect(types).toMatchObject({ Mobile: "id", Pincode: "id", "Daam Rate": "money" });
  expect(named).toMatchObject({
    date: "Kab",
    sales: null,
    price: "Daam Rate",
    quantity: "Units Sold",
    product: "Cheez",
    calculated: true,
  });
});

test("treats long or zero-led digit codes as ids even without a telling name", () => {
  const { types } = analyse("a,b,c\n0012,9876543210,5\n0013,9876543211,7\n");
  expect(types).toEqual({ a: "id", b: "id", c: "number" });
});
