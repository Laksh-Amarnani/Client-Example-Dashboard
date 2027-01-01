export interface Dataset {
  columns: string[];
  rows: string[][];
}

export type ColumnType = "date" | "money" | "quantity" | "number" | "category" | "id" | "text";

export interface Column {
  name: string;
  type: ColumnType;
  blanks: number;
  distinct: number;
}

/** Column index for each role, or null when there is none. */
export interface Mapping {
  date: number | null;
  sales: number | null;
  quantity: number | null;
  price: number | null;
  product: number | null;
  category: number | null;
  region: number | null;
  order: number | null;
  /** Sales is price times quantity because the file has no total column. */
  calculated: boolean;
}

export interface CleanReport {
  blankRows: number;
  totalRows: number;
  duplicates: number;
}

export interface SalesRecord {
  date: number | null;
  sales: number | null;
  quantity: number | null;
  product: string;
  category: string;
  region: string;
  order: string;
}

export interface Group {
  name: string;
  total: number;
}

export interface Summary {
  records: number;
  totalSales: number | null;
  /** Records with an amount; blank ones are not counted. */
  priced: number;
  orders: number | null;
  average: number | null;
  top: { kind: "category" | "product"; name: string } | null;
  series: { unit: "day" | "week" | "month"; points: { start: number; total: number }[] } | null;
  topItems: Group[];
  byCategory: Group[];
  byRegion: Group[];
}
