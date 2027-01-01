import { describe, expect, test } from "vitest";
import { base, count, type Line, rows, text } from "../test/data";
import { generate } from "./generate";
import type { Cell } from "./model";

describe("realistic data", () => {
  const big = { Customers: 100, Orders: 20_000, OrderLines: 20_000 };
  const shares = (list: Line[], key: string) => {
    const totals = new Map<unknown, number>();
    for (const row of list) totals.set(row[key], (totals.get(row[key]) ?? 0) + 1);
    return [...totals.values()].sort((a, b) => b - a).map((value) => value / list.length);
  };
  const top20 = (values: number[]) => values.slice(0, 20).reduce((sum, value) => sum + value, 0);

  test("a few customers matter most, unless the draw is even", () => {
    const realistic = rows(generate(base("commerce", { counts: big })), "Orders");
    expect(top20(shares(realistic, "CustomerId"))).toBeGreaterThan(0.5);
    const even = rows(generate(base("commerce", { counts: big, spread: "even" })), "Orders");
    expect(top20(shares(even, "CustomerId"))).toBeLessThan(0.25);
  });

  test("December sells more than August, and sales grow each year", () => {
    const orders = rows(generate(base("commerce", { counts: big, years: 3 })), "Orders");
    const month = (value: string) =>
      orders.filter((row) => text(row.OrderDate).slice(5, 7) === value).length;
    expect(month("12")).toBeGreaterThan(month("08") * 1.8);
    const year = (value: string) =>
      orders.filter((row) => text(row.OrderDate).startsWith(value)).length;
    expect(year("2025") / year("2024")).toBeCloseTo(1.08, 1);
    expect(year("2026")).toBeGreaterThan(year("2025"));
  });

  test("old orders have arrived and recent ones are on their way", () => {
    const orders = rows(generate(base("commerce", { counts: big })), "Orders");
    const open = orders.filter((row) => ["Processing", "Shipped"].includes(text(row.OrderStatus)));
    expect(open.length).toBeGreaterThan(50);
    expect(open.every((row) => text(row.OrderDate) > "2026-12-20")).toBe(true);
  });

  test("offices, courses and leaves rest at weekends", () => {
    const weekend = (day: Cell | undefined) => new Date(text(day)).getUTCDay() % 6 === 0;
    const sessions = rows(generate(base("training", { counts: { Sessions: 2000 } })), "Sessions");
    expect(count(sessions, (row) => weekend(row.StartDate) || weekend(row.EndDate))).toBe(0);
    const people = rows(generate(base("training")), "Registrations");
    expect(count(people, (row) => row.RegistrationStatus === "Registered")).toBe(0);
    const starts = rows(generate(base("hr", { counts: { Leaves: 400 } })), "Leaves");
    expect(count(starts, (row) => weekend(row.StartDate))).toBe(0);
  });

  test("payments and closings happen on working days", () => {
    const weekend = (day: Cell | undefined) => new Date(text(day)).getUTCDay() % 6 === 0;
    const payments = rows(generate(base("finance")), "Payments");
    expect(count(payments, (row) => weekend(row.PaymentDate)) / payments.length).toBeLessThan(0.03);
    const closed = rows(generate(base("support")), "Tickets").filter((row) => row.ClosedOn);
    expect(count(closed, (row) => weekend(row.ClosedOn)) / closed.length).toBeLessThan(0.05);
  });

  test("short contracts are recent and a larger size is heavier", () => {
    const staff = rows(generate(base("hr")), "Employees");
    const short = staff.filter((row) => row.ContractType !== "Permanent");
    expect(short.length).toBeGreaterThan(20);
    expect(short.every((row) => text(row.HireDate) > "2024-07-01")).toBe(true);
    const items = rows(generate(base("logistics")), "Items").map((row) => Number(row.WeightKg));
    for (let index = 0; index < 10; index += 1) {
      const [small = 0, medium = 0, large = 0] = [0, 10, 20].map((step) => items[index + step]);
      expect(small).toBeLessThanOrEqual(medium);
      expect(medium).toBeLessThanOrEqual(large);
    }
  });
});
