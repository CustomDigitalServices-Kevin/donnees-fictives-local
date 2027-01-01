import { expect, test } from "vitest";
import { domains, generate } from "./generate";
import { checkLinks } from "./links";
import type { Dataset } from "./model";

test("counts the links and finds the broken ones", () => {
  const domain = domains[0];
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
  // 500 orders to customers, 2,000 lines to orders and to products.
  expect(checkLinks(generate({ ...settings, country: "FR", language: "fr" }))).toEqual({
    checked: 4500,
    orphans: 0,
  });
  const broken: Dataset = {
    language: "en",
    tables: [
      {
        id: "A",
        name: "A",
        columns: [
          { name: "Id", type: "integer", primary: true },
          {
            name: "ParentId",
            type: "integer",
            primary: false,
            references: { table: "A", column: "Id" },
          },
        ],
        rows: [
          [1, null],
          [2, 1],
          [3, 9],
        ],
      },
    ],
  };
  expect(checkLinks(broken)).toEqual({ checked: 2, orphans: 1 });
});
