import { dayOfYear } from "../date";
import type { Cell, Context, Language, Row, Text } from "../model";
import type { Random } from "../random";

export function series(count: number, build: (number: number) => Row) {
  return Array.from({ length: count }, (_, index) => build(index + 1));
}

/** "français=English" pairs, separated by bars. */
export function words(list: string): Text[] {
  return list.split("|").map((pair) => {
    const [fr = "", en = ""] = pair.split("=");
    return { fr, en };
  });
}

export function say({ random, language }: Context, list: readonly Text[]) {
  return random.pick(list)[language];
}

export function text(list: readonly Text[], index: number, language: Language) {
  return list[index % list.length]?.[language] ?? "";
}

/** Number the names of a list that starts again, so that they stay distinct. */
export function numbered(name: string, number: number, different: number) {
  const round = Math.ceil(number / different);
  return round > 1 ? `${name} ${String(round)}` : name;
}

export function anyDay({ random, year }: Context, last = 364) {
  return dayOfYear(year, random.int(0, last));
}

/** Two decimals, computed in cents to avoid drifting sums. */
export function money(random: Random, min: number, max: number) {
  return random.int(min * 100, max * 100) / 100;
}

export const cents = (value: unknown) => Math.round(Number(value) * 100);

/** Number of children of each parent: at least one when there are enough, then at random. */
export function share(random: Random, parents: readonly Row[], count: number): Row[] {
  const totals = parents.map(() => 0);
  for (let index = 0; index < count; index += 1) {
    const target = index < parents.length ? index : random.int(0, parents.length - 1);
    totals[target] = (totals[target] ?? 0) + 1;
  }
  return parents.flatMap((parent, index) =>
    Array.from({ length: totals[index] ?? 0 }, () => parent),
  );
}

export function groupBy(rows: readonly Row[], key: string) {
  const groups = new Map<unknown, Row[]>();
  for (const row of rows) {
    const group = groups.get(row[key]);
    if (group) group.push(row);
    else groups.set(row[key], [row]);
  }
  return groups;
}

/** Read a value that must exist: a missing key is a bug, never an empty cell. */
export function read(row: Row | undefined, column: string): Cell {
  const value = row?.[column];
  if (value === undefined) throw Error("Missing value " + column);
  return value;
}
