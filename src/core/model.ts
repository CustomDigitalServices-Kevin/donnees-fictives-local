import type { Random } from "./random";
import type { Spread } from "./spread";

export type Language = "fr" | "en";
export type Text = Readonly<Record<Language, string>>;
export type Cell = string | number | boolean | null;
export type ColumnType = "integer" | "decimal" | "text" | "date" | "boolean";
/** Dates are YYYY-MM-DD texts. */
export type Row = Record<string, Cell>;

export const countries = ["FR", "GB", "US", "CA"] as const;
export type Country = (typeof countries)[number];

export interface ColumnSpec {
  id: string;
  /** Plain letters only: usable as is in SQL, Power Apps and JSON. */
  name: Text;
  type: ColumnType;
  /** "primary", or the table this column points to. */
  key?: string;
}

export interface Context {
  random: Random;
  country: Country;
  language: Language;
  /** Last year of the data. */
  year: number;
  /** Number of years, the last one included. */
  years: number;
  spread: Spread;
  /** Rows of a table generated earlier. */
  rows: (table: string) => Row[];
}

export interface TableSpec {
  id: string;
  name: Text;
  count: number;
  /** This table cannot have more rows than that one. */
  atMost?: string;
  /** This table cannot have fewer rows than that one. */
  atLeast?: string;
  /** This table cannot have more than "max" rows a year for each row of that one. */
  perYear?: { table: string; max: number };
  columns: readonly ColumnSpec[];
  build: (context: Context, count: number) => Row[];
}

export interface Domain {
  id: string;
  name: Text;
  /** Parents before children. */
  tables: readonly TableSpec[];
  /** Fill the values that depend on children, such as totals. */
  finish?: (context: Context) => void;
}

export interface Column {
  name: string;
  type: ColumnType;
  primary: boolean;
  references?: { table: string; column: string };
}

export interface Table {
  id: string;
  name: string;
  columns: Column[];
  rows: Cell[][];
}

export interface Dataset {
  language: Language;
  tables: Table[];
}

export function column(
  id: string,
  fr: string,
  type: ColumnType = "text",
  key?: string,
): ColumnSpec {
  return { id, name: { fr, en: id }, type, ...(key && { key }) };
}
