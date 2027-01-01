import { commerce } from "./domains/commerce";
import { finance } from "./domains/finance";
import { hr } from "./domains/hr";
import { logistics } from "./domains/logistics";
import { support } from "./domains/support";
import { training } from "./domains/training";
import type {
  Column,
  ColumnSpec,
  Country,
  Dataset,
  Domain,
  Language,
  Row,
  TableSpec,
} from "./model";
import { Random } from "./random";
import type { Spread } from "./spread";

export const domains: readonly Domain[] = [commerce, hr, finance, support, logistics, training];

export const limits = {
  rowsPerTable: 20_000,
  minYear: 1950,
  maxYear: 2100,
  years: 5,
  maxSeed: 999_999,
};

export interface Settings {
  domain: Domain;
  country: Country;
  language: Language;
  /** Last year of the data. */
  year: number;
  years: number;
  spread: Spread;
  seed: number;
  /** Rows by table id; the domain's own numbers are used for the others. */
  counts: Readonly<Record<string, number>>;
  /** Columns left out, as "Table.Column" ids. Keys always stay. */
  hidden: ReadonlySet<string>;
}

export type CountProblem =
  | { table: string; code: "range" }
  | { table: string; code: "atLeast" | "atMost"; other: string }
  | { table: string; code: "perYear"; other: string; max: number };

export function countOf(table: TableSpec, counts: Settings["counts"]) {
  return counts[table.id] ?? table.count;
}

export function checkCounts(domain: Domain, counts: Settings["counts"], years: number) {
  const problems: CountProblem[] = [];
  const rows = (id: string) => {
    const other = domain.tables.find((table) => table.id === id);
    return other ? countOf(other, counts) : 0;
  };
  for (const table of domain.tables) {
    const count = countOf(table, counts);
    if (!Number.isInteger(count) || count < 1 || count > limits.rowsPerTable) {
      problems.push({ table: table.id, code: "range" });
    } else if (table.atLeast && count < rows(table.atLeast)) {
      problems.push({ table: table.id, code: "atLeast", other: table.atLeast });
    } else if (table.atMost && count > rows(table.atMost)) {
      problems.push({ table: table.id, code: "atMost", other: table.atMost });
    } else if (table.perYear) {
      const max = rows(table.perYear.table) * table.perYear.max * years;
      if (count > max) {
        problems.push({ table: table.id, code: "perYear", other: table.perYear.table, max });
      }
    }
  }
  return problems;
}

function describe(domain: Domain, spec: ColumnSpec, language: Language): Column {
  const parent = domain.tables.find((table) => table.id === spec.key);
  const primary = parent?.columns.find((column) => column.key === "primary");
  return {
    name: spec.name[language],
    type: spec.type,
    primary: spec.key === "primary",
    ...(parent &&
      primary && {
        references: { table: parent.name[language], column: primary.name[language] },
      }),
  };
}

export function generate(settings: Settings): Dataset {
  const { domain, language, hidden, counts } = settings;
  const problem = checkCounts(domain, counts, settings.years)[0];
  if (problem) throw Error(`${problem.table}: ${problem.code}`);
  const built = new Map<string, Row[]>();
  const context = {
    random: new Random(settings.seed),
    country: settings.country,
    language,
    year: settings.year,
    years: settings.years,
    spread: settings.spread,
    rows: (id: string) => built.get(id) ?? [],
  };
  for (const table of domain.tables) {
    built.set(table.id, table.build(context, countOf(table, counts)));
  }
  domain.finish?.(context);
  const tables = domain.tables.map((table) => {
    const specs = table.columns.filter(({ id, key }) => key ?? !hidden.has(`${table.id}.${id}`));
    return {
      id: table.id,
      name: table.name[language],
      columns: specs.map((spec) => describe(domain, spec, language)),
      rows: context.rows(table.id).map((row) => specs.map(({ id }) => row[id] ?? null)),
    };
  });
  return { language, tables };
}
