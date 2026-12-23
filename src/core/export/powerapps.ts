import type { Cell, ColumnType, Dataset, Table } from "../model";

export type Separator = "," | ";";

/** Microsoft links longer formulas to a slow start of Power Apps Studio, see docs/sources.md. */
export const longFormula = {
  characters: 256_000,
  source:
    "https://learn.microsoft.com/power-apps/maker/canvas-apps/working-with-large-apps#split-up-long-formulas",
};

const BATCH = 100;

/** Formulas for a button's OnSelect: one collection per table. */
export function toPowerApps({ tables }: Dataset, separator: Separator) {
  const next = separator + " ";
  const chain = separator === ";" ? ";;" : ";";
  const literal = (value: Cell, type: ColumnType) => {
    if (value === null) return "Blank()";
    if (type === "date") return `Date(${String(value).split("-").map(Number).join(next)})`;
    if (typeof value === "number") {
      return separator === ";" ? String(value).replace(".", ",") : String(value);
    }
    return typeof value === "string" ? `"${value.replaceAll('"', '""')}"` : String(value);
  };
  const collect = ({ name, columns, rows }: Table) => {
    const records = rows.map((row) => {
      const fields = columns.map((column, index) => {
        return `${column.name}: ${literal(row[index] ?? null, column.type)}`;
      });
      return `  {${fields.join(next)}}`;
    });
    const calls: string[] = [];
    for (let start = 0; start < records.length; start += BATCH) {
      const list = records.slice(start, start + BATCH).join(separator + "\n");
      calls.push(`${start ? "Collect" : "ClearCollect"}(${name}${separator}\n${list}\n)`);
    }
    return calls;
  };
  return tables.flatMap(collect).join(chain + "\n") + "\n";
}
