import { domains, type Settings } from "../core/generate";
import type { Cell, Dataset } from "../core/model";

export type Line = Record<string, Cell>;
export function rows(dataset: Dataset, id: string): Line[] {
  const table = dataset.tables.find((item) => item.id === id);
  if (!table) throw Error("No table " + id);
  return table.rows.map((row) =>
    Object.fromEntries(table.columns.map(({ name }, index) => [name, row[index] ?? null])),
  );
}
export const text = (value: Cell | undefined) => String(value);
export const count = (list: Line[], broken: (row: Line) => boolean) => list.filter(broken).length;
/** Settings of the page for a domain, apart from a few changes. */
export const base = (id: string, change: Partial<Settings> = {}): Settings => {
  const domain = domains.find((item) => item.id === id);
  if (!domain) throw Error("No domain " + id);
  return {
    domain,
    country: "FR",
    language: "en",
    year: 2026,
    years: 1,
    spread: "realistic",
    seed: 1,
    counts: {},
    hidden: new Set(),
    ...change,
  };
};
