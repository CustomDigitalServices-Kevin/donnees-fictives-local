import type { Dataset } from "./model";

/** Follow every foreign key and count those that point to nothing. */
export function checkLinks({ tables }: Dataset) {
  const keys = new Map(
    tables.map(({ name, columns, rows }) => {
      const index = columns.findIndex((column) => column.primary);
      return [name, new Set(rows.map((row) => row[index]))];
    }),
  );
  let checked = 0;
  let orphans = 0;
  for (const { columns, rows } of tables) {
    columns.forEach(({ references }, index) => {
      if (!references) return;
      const targets = keys.get(references.table);
      for (const row of rows) {
        // An empty key is allowed: the top manager reports to nobody.
        if (row[index] === null) continue;
        checked += 1;
        if (!targets?.has(row[index])) orphans += 1;
      }
    });
  }
  return { checked, orphans };
}
