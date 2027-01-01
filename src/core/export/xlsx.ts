import * as XLSX from "xlsx";
import { daysBetween } from "../date";
import type { Cell, ColumnType, Dataset } from "../model";
import { addTables } from "./tables";

const headers: Record<ColumnType, number> = {
  integer: 10,
  decimal: 12,
  text: 24,
  date: 12,
  boolean: 10,
};

function cell(value: Cell, type: ColumnType): XLSX.CellObject | null {
  if (value === null) return null;
  if (type === "date") {
    // Excel counts days from 1899-12-30 for every date after February 1900.
    return { t: "n", v: daysBetween("1899-12-30", String(value)), z: "yyyy-mm-dd" };
  }
  if (typeof value === "number")
    return { t: "n", v: value, ...(type === "decimal" && { z: "0.00" }) };
  return typeof value === "boolean" ? { t: "b", v: value } : { t: "s", v: value };
}

/** One sheet per table, formatted as an Excel table of the same name. */
export function toXlsx(dataset: Dataset) {
  const book = XLSX.utils.book_new();
  for (const { name, columns, rows } of dataset.tables) {
    const sheet = XLSX.utils.aoa_to_sheet([
      columns.map((column) => column.name),
      ...rows.map((row) => row.map((value, index) => cell(value, columns[index]?.type ?? "text"))),
    ]);
    sheet["!cols"] = columns.map(({ name: title, type }) => ({
      wch: Math.max(headers[type], title.length + 4),
    }));
    XLSX.utils.book_append_sheet(book, sheet, name);
  }
  const workbook = XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return addTables(workbook, dataset);
}
