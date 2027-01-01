import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import { NO_FILTERS, Session } from "../src/app/session";
import { brand } from "../src/brand.config";
import { readCsv } from "../src/data/read";
import type { Dataset } from "../src/data/types";
import { brandCss } from "../src/render/brand";
import { formats } from "../src/render/format";
import * as render from "../src/render/view";

// Only what the dashboard shows; customer names and addresses are not published.
const SHIPPED = ["Order ID", "Order Date", "Product Name", "Category", "Region", "Sales"];

export function sample(): Dataset {
  const data = readCsv(readFileSync(new URL("../train.csv", import.meta.url)));
  const keep = SHIPPED.map((name) => data.columns.indexOf(name));
  return { columns: SHIPPED, rows: data.rows.map((row) => keep.map((i) => row[i])) };
}

function fill(html: string): string {
  // Rows that look identical after dropping columns are real sales, so keep them.
  const view = new Session(sample(), true).view(NO_FILTERS);
  const f = formats(brand.locale, brand.currency, view.symbol);
  const values: Record<string, string> = {
    CLIENT: render.esc(brand.clientName),
    CREDIT: render.esc(brand.credit),
    MIN: view.options.minDate,
    MAX: view.options.maxDate,
    CATEGORIES: render.choices("All categories", view.options.categories),
    REGIONS: render.choices("All regions", view.options.regions),
    CARDS: render.cards(view, f),
    INSIGHTS: render.insightList(view),
    CHARTS: render.charts(view, f),
    TABLE: render.table(view),
    PAGE: render.pageLabel(view, f),
  };
  return html.replace(/%([A-Z]+)%/g, (all, key) => values[key] ?? all).replaceAll('"/logo.svg"', `"/${brand.logo}"`);
}

export function site(): Plugin {
  return {
    name: "site",
    resolveId: (id) => (id === "virtual:sample" || id === "virtual:brand.css" ? `\0${id}` : undefined),
    load(id) {
      if (id === "\0virtual:sample") return `export default ${JSON.stringify(sample())}`;
      if (id === "\0virtual:brand.css") return brandCss(brand.mainColor);
    },
    transformIndexHtml: { order: "pre", handler: fill },
  };
}
