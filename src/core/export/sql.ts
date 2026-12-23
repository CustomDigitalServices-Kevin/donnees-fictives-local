import type { Cell, ColumnType, Dataset, Table } from "../model";

export type Dialect = "standard" | "sqlserver";

const types: Record<Dialect, Record<ColumnType, string>> = {
  standard: {
    integer: "integer",
    decimal: "decimal(12, 2)",
    text: "varchar(200)",
    date: "date",
    boolean: "boolean",
  },
  sqlserver: {
    integer: "int",
    decimal: "decimal(12, 2)",
    text: "nvarchar(200)",
    date: "date",
    boolean: "bit",
  },
};

/** SQL Server refuses more than 1,000 rows in one INSERT. */
const BATCH = 500;

export function toSql({ tables }: Dataset, dialect: Dialect) {
  const server = dialect === "sqlserver";
  const name = (text: string) => (server ? `[${text}]` : `"${text}"`);
  const literal = (value: Cell) => {
    if (value === null) return "NULL";
    if (typeof value === "boolean") return server ? (value ? "1" : "0") : value ? "TRUE" : "FALSE";
    if (typeof value === "number") return String(value);
    return (server && /[^\x20-\x7e]/.test(value) ? "N'" : "'") + value.replaceAll("'", "''") + "'";
  };
  const create = (table: Table) => {
    const lines = table.columns.map(({ name: column, type, primary }) => {
      return `  ${name(column)} ${types[dialect][type]}${primary ? " NOT NULL PRIMARY KEY" : ""}`;
    });
    for (const { name: column, references } of table.columns) {
      if (!references) continue;
      const target = `${name(references.table)} (${name(references.column)})`;
      lines.push(`  FOREIGN KEY (${name(column)}) REFERENCES ${target}`);
    }
    return `CREATE TABLE ${name(table.name)} (\n${lines.join(",\n")}\n);\n`;
  };
  const insert = (table: Table) => {
    const into = `INSERT INTO ${name(table.name)} (${table.columns.map((column) => name(column.name)).join(", ")}) VALUES\n`;
    const statements: string[] = [];
    for (let start = 0; start < table.rows.length; start += BATCH) {
      const rows = table.rows
        .slice(start, start + BATCH)
        .map((row) => `  (${row.map(literal).join(", ")})`);
      statements.push(into + rows.join(",\n") + ";\n");
    }
    return statements.join("");
  };
  return tables.map((table) => create(table) + insert(table)).join("\n");
}
