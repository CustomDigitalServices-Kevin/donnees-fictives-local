import {
  checkCounts,
  type CountProblem,
  countOf,
  domains,
  limits,
  type Settings,
} from "../core/generate";
import type { Country, Domain, Language } from "../core/model";

export interface Form {
  domainId: string;
  country: Country;
  year: string;
  seed: string;
  /** Typed text by table id. */
  counts: Readonly<Record<string, string>>;
  hidden: ReadonlySet<string>;
}

export interface Reading {
  domain: Domain;
  yearOk: boolean;
  seedOk: boolean;
  problems: CountProblem[];
  settings: Settings | null;
}

export function fill(text: string, values: Readonly<Record<string, string | number>>) {
  return text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));
}

export function initialForm(language: Language, year: number): Form {
  return {
    domainId: "commerce",
    country: language === "fr" ? "FR" : "GB",
    year: String(year),
    seed: "1",
    counts: {},
    hidden: new Set(),
  };
}

/** Whole number inside the limits, or NaN. */
export function readInteger(text: string, min: number, max: number) {
  const clean = text.replace(/\s/gu, "");
  const value = /^\d+$/.test(clean) ? Number(clean) : Number.NaN;
  return value >= min && value <= max ? value : Number.NaN;
}

export function readForm(form: Form, language: Language): Reading {
  const domain = domains.find(({ id }) => id === form.domainId);
  if (!domain) throw Error("Unknown domain " + form.domainId);
  const year = readInteger(form.year, limits.minYear, limits.maxYear);
  const seed = readInteger(form.seed, 0, limits.maxSeed);
  const counts = Object.fromEntries(
    domain.tables.map((table) => {
      const text = form.counts[table.id] ?? String(countOf(table, {}));
      return [table.id, readInteger(text, 1, limits.rowsPerTable)];
    }),
  );
  const problems = checkCounts(domain, counts);
  const yearOk = !Number.isNaN(year);
  const seedOk = !Number.isNaN(seed);
  const ok = yearOk && seedOk && !problems.length;
  const { country, hidden } = form;
  return {
    domain,
    yearOk,
    seedOk,
    problems,
    settings: ok ? { domain, country, language, year, seed, counts, hidden } : null,
  };
}
