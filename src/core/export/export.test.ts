import { mkdirSync, writeFileSync } from "node:fs";
import * as XLSX from "xlsx";
import { expect, test } from "vitest";
import { domains, generate } from "../generate";
import type { Dataset, Language } from "../model";
import { toPowerApps } from "./powerapps";
import { toSql } from "./sql";
import { toCsv, toJson } from "./text";
import { toXlsx } from "./xlsx";
import { editZip, toZip } from "./zip";

const tricky: Dataset = {
  language: "fr",
  tables: [
    {
      id: "T",
      name: "Essai",
      columns: [
        { name: "Id", type: "integer", primary: true },
        { name: "Texte", type: "text", primary: false },
        { name: "Montant", type: "decimal", primary: false },
        { name: "Jour", type: "date", primary: false },
        { name: "Actif", type: "boolean", primary: false },
      ],
      rows: [
        [1, `L'été ; "vrai", oui`, 1234.5, "2028-02-29", true],
        [2, null, null, null, false],
      ],
    },
  ],
};
const table = tricky.tables[0];
if (!table) throw Error("No table");

test("writes CSV the way each language opens it in Excel", () => {
  expect(toCsv(table, "fr")).toBe(
    '\uFEFFId;Texte;Montant;Jour;Actif\r\n1;"L\'été ; ""vrai"", oui";1234,50;2028-02-29;VRAI\r\n2;;;;FAUX\r\n',
  );
  expect(toCsv(table, "en")).toContain('1,"L\'été ; ""vrai"", oui",1234.50,2028-02-29,true');
});

test("writes JSON with one list per table", () => {
  expect(JSON.parse(toJson(tricky))).toEqual({
    Essai: [
      { Id: 1, Texte: `L'été ; "vrai", oui`, Montant: 1234.5, Jour: "2028-02-29", Actif: true },
      { Id: 2, Texte: null, Montant: null, Jour: null, Actif: false },
    ],
  });
});

test("writes SQL for both families of engines", () => {
  const standard = toSql(tricky, "standard");
  expect(standard).toContain(`(1, 'L''été ; "vrai", oui', 1234.5, '2028-02-29', TRUE)`);
  const server = toSql(tricky, "sqlserver");
  expect(server).toContain(`(1, N'L''été ; "vrai", oui', 1234.5, '2028-02-29', 1)`);
  expect(server).toContain("[Id] int NOT NULL PRIMARY KEY");
});

test("writes Power Apps collections with both separators", () => {
  expect(toPowerApps(tricky, ";")).toBe(
    'ClearCollect(Essai;\n  {Id: 1; Texte: "L\'été ; ""vrai"", oui"; Montant: 1234,5; Jour: Date(2028; 2; 29); Actif: true};\n  {Id: 2; Texte: Blank(); Montant: Blank(); Jour: Blank(); Actif: false}\n)\n',
  );
  expect(toPowerApps(tricky, ",")).toContain("Montant: 1234.5, Jour: Date(2028, 2, 29)");
});

test("writes typed Excel cells, one sheet per table", () => {
  const book = XLSX.read(toXlsx(tricky), { type: "array", cellNF: true });
  expect(book.SheetNames).toEqual(["Essai"]);
  const sheet = book.Sheets.Essai;
  // 2028-02-29 is day 46812: 2028-01-01 is 46753, plus 59 days.
  expect(sheet?.D2).toMatchObject({ t: "n", v: 46812, z: "yyyy-mm-dd" });
  expect(sheet?.C2).toMatchObject({ t: "n", v: 1234.5 });
  expect(sheet?.E3).toMatchObject({ t: "b", v: false });
  expect(sheet?.B3).toBeUndefined();
});

test("zips files that any reader opens, and refuses a missing part", () => {
  const zip = toZip(
    new Map([
      ["Clients.csv", "Prénom;Zoé"],
      ["Pays.csv", "Pays"],
    ]),
  );
  // Node gives a view on a larger buffer: copy it.
  const content = new Uint8Array(zip).buffer;
  const seen: string[] = [];
  editZip(content, (read) => {
    seen.push(read("Clients.csv"), read("Pays.csv"));
    return new Map();
  });
  expect(seen).toEqual(["Prénom;Zoé", "Pays"]);
  expect(() => editZip(content, (read) => new Map([["a", read("Absent.csv")]]))).toThrow(
    "Missing part Absent.csv",
  );
});

test("codes with leading zeros stay texts in the workbook", () => {
  const domain = domains.find(({ id }) => id === "logistics");
  if (!domain) throw Error("No domain");
  const settings = {
    domain,
    year: 2025,
    years: 1,
    spread: "realistic" as const,
    seed: 1,
    counts: {},
    hidden: new Set<string>(),
  };
  const book = XLSX.read(toXlsx(generate({ ...settings, country: "FR", language: "fr" })), {
    type: "array",
  });
  expect(book.Sheets.Articles?.B2).toMatchObject({ t: "s", v: "000037" });
});

// Files read by acceptance/, which runs Microsoft's own parsers and Excel.
test("writes the bench files", () => {
  mkdirSync("acceptance-out", { recursive: true });
  for (const domain of domains) {
    for (const language of ["fr", "en"] satisfies Language[]) {
      const dataset = generate({
        domain,
        language,
        country: language === "fr" ? "FR" : "GB",
        year: 2025,
        years: 1,
        spread: "realistic",
        seed: 1,
        counts: {},
        hidden: new Set(),
      });
      const path = `acceptance-out/${domain.id}.${language}`;
      writeFileSync(path + ".sql", toSql(dataset, "sqlserver"));
      writeFileSync(path + ".fx", toPowerApps(dataset, language === "fr" ? ";" : ","));
      writeFileSync(path + ".json", toJson(dataset));
      writeFileSync(path + ".xlsx", new Uint8Array(toXlsx(dataset)));
    }
  }
});
