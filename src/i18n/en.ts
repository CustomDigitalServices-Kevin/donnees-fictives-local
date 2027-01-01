import type { fr } from "./fr";
import type { Dictionary } from "./language";

export const en: Dictionary<typeof fr> = {
  title: "Fake Data Generator",
  tagline: "Create linked tables for a demo or a training course, then export them.",
  privacy:
    "Everything is created in this browser and nothing is sent. Only the interface language is stored.",
  marks:
    "Independent tool by Custom Digital Services. Excel, Power Apps and SQL Server are Microsoft trademarks.",
  setup: "Choose the data",
  domain: "Domain",
  country: "Country",
  year: "Last year",
  years: "Number of years",
  yearsHint: "With several years, you can compare them.",
  yearsError: "Enter a whole number between 1 and {max}.",
  spread: "Distribution",
  spreads: { realistic: "Realistic", even: "Even" },
  spreadHints: {
    realistic:
      "Seasons, working days, 8% growth a year, a few large customers or suppliers, and statuses that follow the dates.",
    even: "Every day, customer and status is equally likely.",
  },
  yearError: "Enter a year between {min} and {max}.",
  seed: "Draw number",
  seedHint: "The same number gives the same data again.",
  seedError: "Enter a whole number between 0 and {max}.",
  shuffle: "New draw",
  languageHint: "Table names and labels follow the interface language.",
  tables: "Set up the tables",
  rows: "Rows",
  keptColumns: "Columns: {kept} of {all}",
  keyHint: "Keys are always exported: they link the tables.",
  key: "key",
  problems: {
    range: "Enter a whole number between 1 and {max}.",
    atLeast: "Each row of {other} needs at least one row here.",
    atMost: "There cannot be more rows than in {other}.",
    perYear:
      "At most {max} rows with these settings: 12 a year for each row of {other}. Beyond that, leaves would overlap.",
  },
  preview: "Check the preview",
  previewTable: "Table shown",
  previewCaption: "{name}: first {shown} rows of {all}",
  linked: "Every key is linked: {count} links checked, no orphan.",
  yes: "Yes",
  no: "No",
  empty: "empty",
  export: "Export",
  format: "Format",
  formats: {
    xlsx: "Excel (.xlsx)",
    csv: "CSV",
    json: "JSON",
    sql: "SQL",
    powerapps: "Power Apps collections",
  },
  formatHints: {
    xlsx: "One workbook, one sheet per table. Each sheet is an Excel table that Power Apps and Power Automate can read.",
    csv: "One file per table, or all of them in a zip file. In UTF-8, with commas and decimal points.",
    json: "A single file, one list per table.",
    sql: "Creates the tables with their keys, then inserts the rows.",
    powerapps:
      "Paste the formula in the OnSelect property of a button. It creates one collection per table.",
  },
  dialect: "SQL engine",
  dialects: { sqlserver: "SQL Server", standard: "PostgreSQL or SQLite" },
  separator: "Power Apps Studio separator",
  separators: { semicolon: "Semicolon ;", comma: "Comma ," },
  download: "Download {name}",
  copyScript: "Copy the text",
  size: "{count} characters",
  longFormula:
    "Long formula. Microsoft reports that nearly all apps that are slow to open in Power Apps Studio have a formula of more than 256,000 characters. Reduce the number of rows, or spread the collections over several buttons.",
  longFormulaSource: "Source: Microsoft Learn",
};
