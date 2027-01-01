import {
  checkCounts,
  type CountProblem,
  countOf,
  domains,
  limits,
  type Settings,
} from "../core/generate";
import type { Country, Domain, Language } from "../core/model";
import type { Spread } from "../core/spread";

export interface Form {
  domainId: string;
  country: Country;
  /** Last year of the data. */
  year: string;
  years: string;
  spread: Spread;
  seed: string;
  /** Typed text by table id. */
  counts: Readonly<Record<string, string>>;
  hidden: ReadonlySet<string>;
}

export interface Reading {
  domain: Domain;
  yearOk: boolean;
  yearsOk: boolean;
  seedOk: boolean;
  problems: CountProblem[];
  settings: Settings | null;
}

export function fill(text: string, values: Readonly<Record<string, string | number>>) {
  return text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));
}

/** The last complete year: a shipped order must not be dated next month. */
export function initialForm(language: Language, today: Date): Form {
  return {
    domainId: "commerce",
    country: language === "fr" ? "FR" : "GB",
    year: String(today.getFullYear() - 1),
    years: "1",
    spread: "realistic",
    seed: "1",
    counts: {},
    hidden: new Set(),
  };
}

/** Whole number inside the limits, or NaN. Thousands may be separated as the language writes them. */
export function readInteger(text: string, min: number, max: number, language: Language) {
  const spaced = text.replace(/\s/gu, "");
  const grouped = language === "en" && /^\d{1,3}(,\d{3})+$/.test(spaced);
  const clean = grouped ? spaced.replaceAll(",", "") : spaced;
  const value = /^\d+$/.test(clean) ? Number(clean) : Number.NaN;
  return value >= min && value <= max ? value : Number.NaN;
}

export function readForm(form: Form, language: Language): Reading {
  const domain = domains.find(({ id }) => id === form.domainId);
  if (!domain) throw Error("Unknown domain " + form.domainId);
  const year = readInteger(form.year, limits.minYear, limits.maxYear, language);
  const years = readInteger(form.years, 1, limits.years, language);
  const seed = readInteger(form.seed, 0, limits.maxSeed, language);
  const counts = Object.fromEntries(
    domain.tables.map((table) => {
      const text = form.counts[table.id] ?? String(countOf(table, {}));
      return [table.id, readInteger(text, 1, limits.rowsPerTable, language)];
    }),
  );
  const yearsOk = !Number.isNaN(years);
  // While the number of years is wrong, only that field is to blame.
  const problems = checkCounts(domain, counts, yearsOk ? years : limits.years);
  const yearOk = !Number.isNaN(year);
  const seedOk = !Number.isNaN(seed);
  const ok = yearOk && yearsOk && seedOk && !problems.length;
  const { country, hidden, spread } = form;
  return {
    domain,
    yearOk,
    yearsOk,
    seedOk,
    problems,
    settings: ok ? { domain, country, language, year, years, spread, seed, counts, hidden } : null,
  };
}
