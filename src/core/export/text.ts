import type { Cell, ColumnType, Dataset, Table } from "../model";

/** Semicolon, decimal comma, VRAI and FAUX in French, comma and decimal point in English, as Excel expects. */
export function toCsv(table: Table, language: Dataset["language"]) {
  const separator = language === "fr" ? ";" : ",";
  const cell = (value: Cell, type: ColumnType) => {
    if (value === null) return "";
    if (typeof value === "number" && type === "decimal") {
      const text = value.toFixed(2);
      return language === "fr" ? text.replace(".", ",") : text;
    }
    if (typeof value === "boolean" && language === "fr") return value ? "VRAI" : "FAUX";
    const text = String(value);
    return /[";,\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
  };
  const lines = [
    table.columns.map(({ name }) => name).join(separator),
    ...table.rows.map((row) =>
      row.map((value, index) => cell(value, table.columns[index]?.type ?? "text")).join(separator),
    ),
  ];
  // The mark tells Excel that the file is UTF-8.
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}

export function toJson({ tables }: Dataset) {
  const entries = tables.map(({ name, columns, rows }) => [
    name,
    rows.map((row) =>
      Object.fromEntries(columns.map((column, index) => [column.name, row[index]])),
    ),
  ]);
  return JSON.stringify(Object.fromEntries(entries), null, 2) + "\n";
}
