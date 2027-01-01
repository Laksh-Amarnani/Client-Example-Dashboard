import { brand } from "../brand.config";
import { buildRecords, BLANK, generalSummary, summarise } from "../data/aggregate";
import { cleanRows } from "../data/clean";
import { detectColumns, guessMapping } from "../data/detect";
import { toCsv } from "../data/export";
import { insights } from "../data/insights";
import type { Column, Dataset, Mapping, SalesRecord } from "../data/types";
import { formats } from "../render/format";

export const PAGE_SIZE = 50;

export interface Filters {
  from: string; // yyyy-mm-dd or ""
  to: string;
  category: string;
  region: string;
  search: string;
  page: number;
}
export const NO_FILTERS: Filters = { from: "", to: "", category: "", region: "", search: "", page: 1 };

export interface Options {
  mapping?: Mapping;
  /** null means decide from the data. */
  dayFirst?: boolean | null;
  keepDuplicates?: boolean;
}

export class Session {
  columns!: Column[];
  mapping!: Mapping;
  private rows!: string[][];
  private report!: ReturnType<typeof cleanRows>["report"];
  private built!: ReturnType<typeof buildRecords>;
  private dayFirst: boolean | null = null;
  private keepDuplicates: boolean;

  constructor(
    private data: Dataset,
    keepDuplicates = false,
  ) {
    this.keepDuplicates = keepDuplicates;
    this.clean();
    this.mapping = guessMapping(this.columns);
    this.build();
  }

  private clean() {
    ({ rows: this.rows, report: this.report } = cleanRows(this.data.rows, this.keepDuplicates));
    this.columns = detectColumns(this.data.columns, this.rows);
  }

  private build() {
    this.built = buildRecords(this.rows, this.mapping, brand.dayFirst, this.dayFirst);
  }

  update({ mapping, dayFirst, keepDuplicates }: Options) {
    if (keepDuplicates !== undefined && keepDuplicates !== this.keepDuplicates) {
      this.keepDuplicates = keepDuplicates;
      this.clean();
    }
    if (dayFirst !== undefined) this.dayFirst = dayFirst;
    if (mapping) this.mapping = mapping;
    this.build();
  }

  private filtered(filters: Filters): number[] {
    const from = filters.from ? Date.parse(filters.from) : -Infinity;
    const to = filters.to ? Date.parse(filters.to) : Infinity;
    const dated = filters.from !== "" || filters.to !== "";
    const is = (value: string, wanted: string) => !wanted || (value || BLANK) === wanted;
    const out: number[] = [];
    this.built.records.forEach((r, i) => {
      if (dated && (r.date === null || r.date < from || r.date > to)) return;
      if (is(r.category, filters.category) && is(r.region, filters.region)) out.push(i);
    });
    return out;
  }

  private shownColumns(): number[] {
    const m = this.mapping;
    const mapped = [m.date, m.product, m.category, m.region, m.calculated ? null : m.sales];
    if (m.sales === null && !m.calculated) return this.data.columns.map((_, i) => i).slice(0, 6);
    return mapped.filter((i): i is number => i !== null);
  }

  private searched(indices: number[], search: string): number[] {
    const wanted = search.trim().toLowerCase();
    if (!wanted) return indices;
    const shown = this.shownColumns();
    return indices.filter((i) => shown.some((c) => this.rows[i][c].toLowerCase().includes(wanted)));
  }

  view(filters: Filters) {
    const indices = this.filtered(filters);
    const records: SalesRecord[] = indices.map((i) => this.built.records[i]);
    const symbol = this.built.mixedCurrency ? null : this.built.currency || undefined;
    const f = formats(brand.locale, brand.currency, symbol);
    const summary = summarise(records, this.mapping);

    const found = this.searched(indices, filters.search);
    const date = (i: number) => this.built.records[i].date ?? -Infinity;
    if (this.mapping.date !== null) found.sort((a, b) => date(b) - date(a));
    const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const page = Math.min(Math.max(1, filters.page), pages);

    const shown = this.shownColumns();
    const head = shown.map((c) => ({ label: this.data.columns[c], num: c === this.mapping.sales }));
    const cells = (i: number) => {
      const r = this.built.records[i];
      const out = shown.map((c) => {
        if (c === this.mapping.date && r.date !== null) return f.day(r.date);
        if (c === this.mapping.sales && r.sales !== null) return f.money(r.sales);
        return this.rows[i][c];
      });
      if (this.mapping.calculated) out.push(r.sales === null ? "" : f.money(r.sales));
      return out;
    };
    if (this.mapping.calculated) head.push({ label: "Sales (calculated)", num: true });

    const distinct = (key: "category" | "region") =>
      this.mapping[key] === null ? [] : [...new Set(this.built.records.map((r) => r[key] || BLANK))].sort();
    const dates = this.built.records.flatMap((r) => (r.date === null ? [] : [r.date]));
    const iso = (t: number) => (Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : "");

    return {
      columns: this.columns,
      mapping: this.mapping,
      symbol,
      summary,
      insights: insights(records, f.money),
      general: summary.totalSales === null ? generalSummary(this.columns, indices.map((i) => this.rows[i])) : null,
      report: {
        ...this.report,
        badDates: this.built.badDates,
        badNumbers: this.built.badNumbers,
        noAmount: this.mapping.sales === null && !this.mapping.calculated ? 0 : this.built.records.filter((r) => r.sales === null).length,
      },
      dateOrder: this.built.dateOrder,
      keepDuplicates: this.keepDuplicates,
      options: {
        categories: distinct("category"),
        regions: distinct("region"),
        minDate: iso(dates.reduce((a, b) => Math.min(a, b), Infinity)),
        maxDate: iso(dates.reduce((a, b) => Math.max(a, b), -Infinity)),
      },
      table: { head, rows: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(cells), total: found.length, page, pages },
    };
  }

  export(filters: Filters): string {
    const indices = this.searched(this.filtered(filters), filters.search);
    return toCsv(this.data.columns, indices.map((i) => this.rows[i]));
  }
}
export type View = ReturnType<Session["view"]>;
