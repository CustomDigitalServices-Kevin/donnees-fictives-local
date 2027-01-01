import { addDays, dayOfYear, daysBetween } from "./date";
import type { Context } from "./model";
import type { Random } from "./random";

export type Spread = "realistic" | "even";

/**
 * Draw positions in proportion to their weight.
 * Weights only use + - * /, which every browser rounds the same way: a draw number gives the same data everywhere.
 */
function weighted(random: Random, weights: readonly number[]) {
  let total = 0;
  const ends = weights.map((weight) => (total += weight));
  return () => {
    const target = random.next() * total;
    let low = 0;
    let high = ends.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((ends[middle] ?? 0) > target) high = middle;
      else low = middle + 1;
    }
    return low;
  };
}

/** How much the first ones dominate: the top 20% get about 60%, 45% or 30% of the draws. */
const flatness = { strong: 0.03, medium: 0.1, light: 0.6 };

/** Realistic data has big and small customers; which ones are big depends on the draw number. */
export function picker<T>(
  { random, spread }: Context,
  list: readonly T[],
  dominance: keyof typeof flatness,
): () => T {
  if (spread === "even") return () => random.pick(list);
  const ranks = list.map((_, index) => index);
  for (let index = ranks.length - 1; index > 0; index -= 1) {
    const other = random.int(0, index);
    const rank = ranks[index] ?? 0;
    ranks[index] = ranks[other] ?? 0;
    ranks[other] = rank;
  }
  const next = weighted(
    random,
    ranks.map((rank) => 1 / (rank + 1 + list.length * flatness[dominance])),
  );
  return () => {
    const item = list[next()];
    if (item === undefined) throw Error("Empty list");
    return item;
  };
}

export interface Season {
  /** Weight of a working day in each month, from January to December. */
  months: readonly number[];
  /** Weight of a Saturday or a Sunday compared with a working day. */
  weekend: number;
}

/** Each year brings 8% more than the one before. */
const GROWTH = 1.08;

export function firstDay({ year, years }: Context) {
  return dayOfYear(year - years + 1, 0);
}

/** The data is a picture taken on the evening of this day: nothing happens later. */
export function lastDay({ year }: Context) {
  return dayOfYear(year + 1, -1);
}

function isWeekend(iso: string) {
  return new Date(iso).getUTCDay() % 6 === 0;
}

/** The Friday before when a realistic day falls on a weekend, unless that is before the earliest day. */
export function workday({ spread }: Context, day: string, earliest: string) {
  if (spread === "even" || !isWeekend(day)) return day;
  const friday = addDays(day, new Date(day).getUTCDay() === 6 ? -1 : -2);
  return friday < earliest ? day : friday;
}

/** Days of the period, drawn with the season or all alike. */
export function calendar(context: Context, { months, weekend }: Season): () => string {
  const { random, spread, year, years } = context;
  const start = year - years + 1;
  const count = daysBetween(firstDay(context), lastDay(context)) + 1;
  if (spread === "even") return () => dayOfYear(start, random.int(0, count - 1));
  const weights = Array.from({ length: count }, (_, index) => {
    const day = dayOfYear(start, index);
    let growth = 1;
    for (let past = start; past < Number(day.slice(0, 4)); past += 1) growth *= GROWTH;
    return (months[Number(day.slice(5, 7)) - 1] ?? 0) * growth * (isWeekend(day) ? weekend : 1);
  });
  const next = weighted(random, weights);
  return () => dayOfYear(start, next());
}
