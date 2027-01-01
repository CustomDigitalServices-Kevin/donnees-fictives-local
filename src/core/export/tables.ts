import * as XLSX from "xlsx";
import type { Dataset, Table } from "../model";
import { editZip } from "./zip";

const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const relations = "http://schemas.openxmlformats.org/package/2006/relationships";
const tableRelation = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/table";
const tableType = "application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml";

/** Names only hold plain letters, so nothing has to be escaped here. */
function tablePart({ name, columns, rows }: Table, id: string) {
  const end = XLSX.utils.encode_cell({ r: rows.length, c: columns.length - 1 });
  const list = columns.map((column, index) => {
    return `<tableColumn id="${String(index + 1)}" name="${column.name}"/>`;
  });
  return (
    `${head}<table xmlns="${main}" id="${id}" name="${name}" displayName="${name}" ref="A1:${end}" totalsRowShown="0">` +
    `<autoFilter ref="A1:${end}"/>` +
    `<tableColumns count="${String(columns.length)}">${list.join("")}</tableColumns>` +
    '<tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/>' +
    "</table>"
  );
}

/**
 * Turn each sheet into an Excel table: Power Apps and Power Automate only see data formatted as a table.
 * The library does not write tables. These parts follow a workbook saved by Excel 16.
 */
export function addTables(workbook: ArrayBuffer, { tables }: Dataset) {
  return editZip(workbook, (read) => {
    const files = new Map<string, string>();
    let types = read("[Content_Types].xml");
    tables.forEach((table, index) => {
      const id = String(index + 1);
      const sheet = `xl/worksheets/sheet${id}.xml`;
      files.set(`xl/tables/table${id}.xml`, tablePart(table, id));
      files.set(
        `xl/worksheets/_rels/sheet${id}.xml.rels`,
        `${head}<Relationships xmlns="${relations}"><Relationship Id="rId1" Type="${tableRelation}" Target="../tables/table${id}.xml"/></Relationships>`,
      );
      files.set(
        sheet,
        read(sheet).replace(
          "</worksheet>",
          '<tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>',
        ),
      );
      types = types.replace(
        "</Types>",
        `<Override PartName="/xl/tables/table${id}.xml" ContentType="${tableType}"/></Types>`,
      );
    });
    return files.set("[Content_Types].xml", types);
  });
}
