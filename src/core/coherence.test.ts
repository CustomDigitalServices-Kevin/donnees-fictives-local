import { createHash } from "node:crypto";
import { describe, expect, test } from "vitest";
import { addDays } from "./date";
import { toJson } from "./export/text";
import { checkCounts, domains, generate, limits, type Settings } from "./generate";
import { checkLinks } from "./links";
import { type Cell, countries, type Dataset } from "./model";
import { Random } from "./random";
type Line = Record<string, Cell>;
function rows(dataset: Dataset, id: string): Line[] {
  const table = dataset.tables.find((item) => item.id === id);
  if (!table) throw Error("No table " + id);
  return table.rows.map((row) =>
    Object.fromEntries(table.columns.map(({ name }, index) => [name, row[index] ?? null])),
  );
}
const by = (list: Line[], key: string) => new Map(list.map((row) => [row[key], row]));
const cents = (value: Cell | undefined) => Math.round(Number(value) * 100);
const text = (value: Cell | undefined) => String(value);
type Period = Record<"first" | "last", string>;
/** Number of broken rules: faster than one assertion per cell. */
type Check = (dataset: Dataset, period: Period) => number;
const count = (list: Line[], broken: (row: Line) => boolean) => list.filter(broken).length;
const checks: Record<string, Check> = {
  commerce: (data) => {
    const totals = new Map<unknown, number>();
    for (const line of rows(data, "OrderLines")) {
      totals.set(line.OrderId, (totals.get(line.OrderId) ?? 0) + cents(line.LineAmount));
    }
    return count(
      rows(data, "Orders"),
      (order) => cents(order.TotalAmount) !== totals.get(order.OrderId),
    );
  },
  hr: (data, { first }) => {
    const busy = new Set<string>();
    let wrong = count(rows(data, "Employees"), (row) => text(row.HireDate) >= first);
    for (const leave of rows(data, "Leaves")) {
      for (let day = 0; day < Number(leave.CalendarDays); day += 1) {
        const key = `${text(leave.EmployeeId)}/${addDays(text(leave.StartDate), day)}`;
        if (busy.has(key)) wrong += 1;
        busy.add(key);
      }
      const end = addDays(text(leave.StartDate), Number(leave.CalendarDays) - 1);
      if (end !== leave.EndDate) wrong += 1;
    }
    return wrong;
  },
  finance: (data, { last }) => {
    const invoices = by(rows(data, "Invoices"), "InvoiceId");
    const paid = new Set(rows(data, "Payments").map((row) => row.InvoiceId));
    return (
      rows(data, "Payments").length -
      paid.size +
      count(rows(data, "Payments"), (row) => {
        const invoice = invoices.get(row.InvoiceId);
        return (
          row.Amount !== invoice?.GrossAmount ||
          text(row.PaymentDate) < text(invoice?.InvoiceDate) ||
          text(row.PaymentDate) > last
        );
      }) +
      count([...invoices.values()], (row) => {
        const expected = paid.has(row.InvoiceId ?? null)
          ? "Paid"
          : text(row.DueDate) <= last
            ? "Overdue"
            : "Open";
        return (
          row.InvoiceStatus !== expected ||
          cents(row.NetAmount) + cents(row.TaxAmount) !== cents(row.GrossAmount)
        );
      })
    );
  },
  support: (data) => {
    const tickets = by(rows(data, "Tickets"), "TicketId");
    return (
      count(
        [...tickets.values()],
        (row) => (row.ClosedOn === null) === (row.TicketStatus === "Closed"),
      ) +
      count(rows(data, "Messages"), (row) => {
        const ticket = tickets.get(row.TicketId);
        const late = ticket?.ClosedOn && text(row.SentOn) > text(ticket.ClosedOn);
        return text(row.SentOn) < text(ticket?.OpenedOn) || Boolean(late);
      })
    );
  },
  logistics: (data) => {
    const stock = new Map<string, number>();
    return count(rows(data, "Movements"), (row) => {
      const place = `${text(row.WarehouseId)}/${text(row.ItemId)}`;
      const change = Number(row.Quantity) * (row.Direction === "In" ? 1 : -1);
      const left = (stock.get(place) ?? 0) + change;
      stock.set(place, left);
      return left !== row.StockAfter || left < 0;
    });
  },
  training: (data) => {
    const courses = by(rows(data, "Courses"), "CourseId");
    const booked = new Map<unknown, number>();
    for (const { SessionId: id } of rows(data, "Registrations")) {
      booked.set(id, (booked.get(id) ?? 0) + 1);
    }
    return count(rows(data, "Sessions"), (row) => {
      const days = Number(courses.get(row.CourseId)?.DurationDays);
      return (
        (booked.get(row.SessionId) ?? 0) > Number(row.Seats) ||
        addDays(text(row.StartDate), days - 1) !== row.EndDate
      );
    });
  },
};
/** Only these may fall outside the period: a hiring is older, a due date is a deadline. */
const free = ["HireDate", "DueDate"];
function outside({ tables }: Dataset, { first, last }: Period) {
  let wrong = 0;
  for (const { columns, rows: lines } of tables) {
    columns.forEach(({ type, name }, index) => {
      if (type !== "date" || free.includes(name)) return;
      wrong += lines.filter((row) => {
        const day = row[index];
        return typeof day === "string" && (day < first || day > last);
      }).length;
    });
  }
  return wrong;
}

test("any settings the page accepts give coherent data", () => {
  const random = new Random(2027);
  const sizes = [1, 2, 3, 7, 10, 40, 100, 400, 1500];
  let tried = 0;
  while (tried < 400) {
    const domain = random.pick(domains);
    const counts = Object.fromEntries(domain.tables.map(({ id }) => [id, random.pick(sizes)]));
    const years = random.int(1, limits.years);
    if (checkCounts(domain, counts, years).length) continue;
    tried += 1;
    const settings: Settings = {
      domain,
      country: random.pick(countries),
      language: "en",
      year: random.pick([1950, 2024, 2025, 2026, 2028, 2100]),
      years,
      spread: random.chance(0.6) ? "realistic" : "even",
      seed: random.int(0, limits.maxSeed),
      counts,
      hidden: new Set(),
    };
    const period = {
      first: `${String(settings.year - years + 1)}-01-01`,
      last: `${String(settings.year)}-12-31`,
    };
    const data = generate(settings);
    const label = JSON.stringify({ ...settings, domain: domain.id });
    expect(checkLinks(data).orphans, label).toBe(0);
    expect(outside(data, period), label).toBe(0);
    expect(checks[domain.id]?.(data, period), label).toBe(0);
  }
});

const base = (id: string, change: Partial<Settings> = {}): Settings => {
  const domain = domains.find((item) => item.id === id);
  if (!domain) throw Error("No domain " + id);
  return {
    domain,
    country: "FR",
    language: "en",
    year: 2026,
    years: 1,
    spread: "realistic",
    seed: 1,
    counts: {},
    hidden: new Set(),
    ...change,
  };
};

describe("impossible or extreme calendars", () => {
  test("one employee can take 12 leaves a year, not 300", () => {
    const counts = { Departments: 1, Employees: 1, Leaves: 300 };
    const { domain } = base("hr");
    expect(checkCounts(domain, counts, 1)).toEqual([
      { table: "Leaves", code: "perYear", other: "Employees", max: 12 },
    ]);
    expect(checkCounts(domain, { ...counts, Leaves: 60 }, 5)).toEqual([]);
    for (let seed = 0; seed < 60; seed += 1) {
      const full = { ...counts, Leaves: 12 };
      const data = generate(base("hr", { seed, counts: full }));
      expect(checks.hr?.(data, { first: "2026-01-01", last: "2026-12-31" })).toBe(0);
    }
  });

  test("20,000 messages on one open ticket stop on the last evening", () => {
    const counts = { Agents: 1, Tickets: 1, Messages: 20_000 };
    for (const spread of ["realistic", "even"] as const) {
      for (let seed = 0; seed < 8; seed += 1) {
        const data = generate(base("support", { seed, counts, spread }));
        expect(outside(data, { first: "2026-01-01", last: "2026-12-31" })).toBe(0);
      }
    }
  });

  test("the last day of a leap year can be drawn", () => {
    const counts = { Orders: 20_000, OrderLines: 20_000 };
    const data = generate(base("commerce", { year: 2028, counts, spread: "even" }));
    const days = new Set(rows(data, "Orders").map((row) => row.OrderDate));
    expect(days.size).toBe(366);
  });
});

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
});

// A published draw number must keep its data: change these only with a new major version.
test("a draw number gives the same data in every version", () => {
  const print = (settings: Settings) =>
    createHash("sha256")
      .update(toJson(generate(settings)))
      .digest("hex")
      .slice(0, 16);
  const prints = Object.fromEntries(
    domains.map(({ id }) => [
      id,
      [print(base(id)), print(base(id, { years: 3, country: "US", seed: 7, spread: "even" }))],
    ]),
  );
  expect(prints).toMatchInlineSnapshot(`
    {
      "commerce": [
        "248351e9305d3c23",
        "70b6a3781d352714",
      ],
      "finance": [
        "8f86bd197310b0aa",
        "31c1958abbe8cefb",
      ],
      "hr": [
        "34ca15ae214d2546",
        "87e782c342f2fc77",
      ],
      "logistics": [
        "cfcb8cb493cf1322",
        "48716ee115f9729d",
      ],
      "support": [
        "51d50771d7b1cc54",
        "b89e74c252c12f66",
      ],
      "training": [
        "11b0c0f97eb08700",
        "aa7bf2bd63872c16",
      ],
    }
  `);
});
