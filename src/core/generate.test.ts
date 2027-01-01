import { DatabaseSync } from "node:sqlite";
import { describe, expect, test } from "vitest";
import { toSql } from "./export/sql";
import { read } from "./domains/tools";
import { checkCounts, countOf, domains, generate, limits, type Settings } from "./generate";
import { countries, type Dataset } from "./model";

const commerce = domains[0];
if (!commerce) throw Error("No domain");
const base: Settings = {
  domain: commerce,
  country: "FR",
  language: "en",
  year: 2025,
  years: 1,
  spread: "realistic",
  seed: 1,
  counts: {},
  hidden: new Set(),
};

function records(dataset: Dataset, id: string) {
  const table = dataset.tables.find((item) => item.id === id);
  if (!table) throw Error("No table " + id);
  return table.rows.map((row) =>
    Object.fromEntries(table.columns.map(({ name }, index) => [name, row[index] ?? null])),
  );
}

function domain(id: string) {
  const found = domains.find((item) => item.id === id);
  if (!found) throw Error("No domain " + id);
  return found;
}

/** Load the script in a real engine that refuses a broken reference. */
function database(dataset: Dataset) {
  const engine = new DatabaseSync(":memory:");
  engine.exec("PRAGMA foreign_keys = ON");
  engine.exec(toSql(dataset, "standard"));
  return engine;
}

test("FICHE: 100 customers, 500 orders and 2,000 lines without an orphan key", () => {
  const counts = { Customers: 100, Orders: 500, OrderLines: 2000 };
  const engine = database(generate({ ...base, counts }));
  expect(engine.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  const count = (query: string) => engine.prepare(query).get()?.n;
  expect(count('SELECT count(*) AS n FROM "Customers"')).toBe(100);
  expect(count('SELECT count(*) AS n FROM "Orders"')).toBe(500);
  expect(count('SELECT count(*) AS n FROM "OrderLines"')).toBe(2000);
  expect(
    count(
      'SELECT count(*) AS n FROM "OrderLines" l JOIN "Orders" o USING ("OrderId") JOIN "Customers" c USING ("CustomerId") JOIN "Products" p USING ("ProductId")',
    ),
  ).toBe(2000);
});

describe("every domain, country and language", () => {
  for (const item of domains) {
    test(item.id, () => {
      for (const country of countries) {
        for (const language of ["fr", "en"] as const) {
          const dataset = generate({ ...base, domain: item, country, language });
          const engine = database(dataset);
          expect(engine.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
          dataset.tables.forEach((table, index) => {
            const spec = item.tables[index];
            expect(table.rows).toHaveLength(spec ? countOf(spec, {}) : -1);
            expect(table.columns.filter(({ primary }) => primary)).toHaveLength(1);
            for (const name of [table.name, ...table.columns.map((column) => column.name)]) {
              expect(name).toMatch(/^[A-Za-z]+$/);
            }
            const text = JSON.stringify(table.rows);
            expect(text).not.toMatch(/undefined|NaN|""|Invalid/);
          });
        }
      }
    });
  }

  test("the smallest and largest volumes work", () => {
    for (const item of domains) {
      for (const size of [1, limits.rowsPerTable]) {
        const counts = Object.fromEntries(item.tables.map(({ id }) => [id, size]));
        const dataset = generate({ ...base, domain: item, counts });
        expect(dataset.tables.every(({ rows }) => rows.length === size)).toBe(true);
      }
    }
  });
});

describe("coherent values", () => {
  test("an order adds up its lines, and every order has one", () => {
    const dataset = generate(base);
    const totals = new Map<unknown, number>();
    for (const line of records(dataset, "OrderLines")) {
      const cents = Math.round(Number(line.UnitPrice) * 100) * Number(line.Quantity);
      expect(Math.round(Number(line.LineAmount) * 100)).toBe(cents);
      totals.set(line.OrderId, (totals.get(line.OrderId) ?? 0) + cents);
    }
    for (const order of records(dataset, "Orders")) {
      expect(Math.round(Number(order.TotalAmount) * 100)).toBe(totals.get(order.OrderId));
      expect(order.OrderDate).toMatch(/^2025-/);
    }
  });

  test("a product keeps a plausible category and price", () => {
    const expected: Record<string, [string, number, number]> = {
      Headset: ["Computing", 20, 200],
      Keyboard: ["Computing", 15, 150],
      Diary: ["Office", 5, 40],
      "Standing desk": ["Furniture", 250, 900],
    };
    for (const seed of [1, 2, 3]) {
      const seen = records(generate({ ...base, seed }), "Products").filter((row) => {
        const name = String(row.ProductName).replace(/ \S+$/, "");
        const [category, low, high] = expected[name] ?? [];
        if (!category) return false;
        expect(row.Category).toBe(category);
        expect(Number(row.UnitPrice)).toBeGreaterThanOrEqual(low ?? 0);
        expect(Number(row.UnitPrice)).toBeLessThanOrEqual(high ?? 0);
        return true;
      });
      expect(seen.length).toBeGreaterThan(8);
    }
  });

  test("a warehouse item keeps a plausible category and weight", () => {
    const expected: Record<string, [string, number, number]> = {
      "Wooden pallet": ["Handling", 8, 25],
      Gloves: ["Safety", 0.05, 0.5],
      Label: ["Packaging", 0.05, 1],
    };
    for (const seed of [1, 2, 3]) {
      const items = records(generate({ ...base, domain: domain("logistics"), seed }), "Items");
      for (const [name, [category, low, high]] of Object.entries(expected)) {
        const rows = items.filter((row) => String(row.ItemName).startsWith(name + ","));
        expect(rows).toHaveLength(3);
        for (const row of rows) {
          expect(row.Category).toBe(category);
          expect(Number(row.WeightKg)).toBeGreaterThanOrEqual(low);
          expect(Number(row.WeightKg)).toBeLessThanOrEqual(high);
        }
      }
    }
  });

  test("products and items keep distinct names at any volume", () => {
    const counts = { Products: 200, Items: 200 };
    const products = records(generate({ ...base, counts }), "Products");
    expect(new Set(products.map((row) => row.ProductName)).size).toBe(200);
    const items = records(generate({ ...base, domain: domain("logistics"), counts }), "Items");
    expect(new Set(items.map((row) => row.ItemName)).size).toBe(200);
  });

  test("an employee is never absent twice on the same day", () => {
    for (const seed of [1, 2, 3]) {
      const days = new Set<string>();
      let total = 0;
      for (const row of records(generate({ ...base, seed, domain: domain("hr") }), "Leaves")) {
        const start = Date.parse(String(row.StartDate)) / 86_400_000;
        const end = Date.parse(String(row.EndDate)) / 86_400_000;
        expect(end - start + 1).toBe(row.CalendarDays);
        for (let day = start; day <= end; day++)
          days.add(`${String(row.EmployeeId)}/${String(day)}`);
        total += Number(row.CalendarDays);
      }
      expect(days.size).toBe(total);
    }
  });

  test("an invoice is paid once, in full, after its date", () => {
    const dataset = generate({ ...base, domain: domain("finance") });
    const invoices = new Map(records(dataset, "Invoices").map((row) => [row.InvoiceId, row]));
    const payments = records(dataset, "Payments");
    expect(new Set(payments.map((row) => row.InvoiceId)).size).toBe(payments.length);
    for (const payment of payments) {
      const invoice = invoices.get(payment.InvoiceId);
      expect(invoice?.InvoiceStatus).toBe("Paid");
      expect(payment.Amount).toBe(invoice?.GrossAmount);
      expect(String(payment.PaymentDate) > String(invoice?.InvoiceDate)).toBe(true);
    }
    const paid = [...invoices.values()].filter((row) => row.InvoiceStatus === "Paid");
    expect(paid).toHaveLength(payments.length);
  });

  test("messages stay between the opening and the closing of their ticket", () => {
    const dataset = generate({ ...base, domain: domain("support") });
    const tickets = new Map(records(dataset, "Tickets").map((row) => [row.TicketId, row]));
    for (const message of records(dataset, "Messages")) {
      const ticket = tickets.get(message.TicketId);
      expect(String(message.SentOn) >= String(ticket?.OpenedOn)).toBe(true);
      if (ticket?.ClosedOn) {
        expect(String(message.SentOn) <= String(ticket.ClosedOn)).toBe(true);
      }
    }
  });

  test("a stock follows its movements and never goes below zero", () => {
    const stock = new Map<string, number>();
    for (const row of records(generate({ ...base, domain: domain("logistics") }), "Movements")) {
      const place = `${String(row.WarehouseId)}/${String(row.ItemId)}`;
      const change = Number(row.Quantity) * (row.Direction === "In" ? 1 : -1);
      stock.set(place, (stock.get(place) ?? 0) + change);
      expect(row.StockAfter).toBe(stock.get(place));
      expect(Number(row.StockAfter)).toBeGreaterThanOrEqual(0);
    }
  });

  test("no session is overbooked and each employee reports inside the department", () => {
    const training = generate({ ...base, domain: domain("training") });
    const booked = records(training, "Registrations").map((row) => row.SessionId);
    for (const session of records(training, "Sessions")) {
      expect(booked.filter((id) => id === session.SessionId).length).toBeLessThanOrEqual(
        Number(session.Seats),
      );
    }
    const staff = records(generate({ ...base, domain: domain("hr") }), "Employees");
    for (const row of staff.slice(1)) {
      const manager = staff.find((item) => item.EmployeeId === row.ManagerId);
      const same = manager?.DepartmentId === row.DepartmentId;
      expect(same || manager?.EmployeeId === 1).toBe(true);
    }
    expect(staff[0]?.ManagerId).toBeNull();
  });
});

describe("contact details that belong to nobody", () => {
  const ranges = {
    // Arcep, decision 2025-2215; Ofcom, numbers for drama; NANPA, 555 line numbers.
    FR: /^(01 99 00|02 61 91|03 53 01|04 65 71|05 36 49|06 39 98) \d\d \d\d$/,
    GB: /^(07700 900\d{3}|01632 960\d{3})$/,
    US: /^\(\d{3}\) 555-01\d\d$/,
    CA: /^\(\d{3}\) 555-01\d\d$/,
  };
  test("phones stay in the fictional ranges and addresses use example.com", () => {
    for (const country of countries) {
      const emails = records(generate({ ...base, country }), "Customers").map((row) => {
        expect(row.Phone).toMatch(ranges[country]);
        expect(row.Email).toMatch(/^[a-z]+\.[a-z]+\d+@example\.com$/);
        return row.Email;
      });
      expect(new Set(emails).size).toBe(emails.length);
    }
  });
});

describe("settings", () => {
  test("the same seed gives the same data, another one does not", () => {
    expect(generate(base)).toEqual(generate(base));
    expect(generate({ ...base, seed: 2 })).not.toEqual(generate(base));
  });

  test("hides columns but keeps the keys", () => {
    const hidden = new Set(["Customers.Phone", "Customers.CustomerId", "Orders.TotalAmount"]);
    const dataset = generate({ ...base, hidden });
    const names = dataset.tables.map((table) => table.columns.map(({ name }) => name));
    expect(names[0]).not.toContain("Phone");
    expect(names[0]).toContain("CustomerId");
    expect(names[2]).toEqual(["OrderId", "CustomerId", "OrderDate", "OrderStatus", "Currency"]);
    expect(database(dataset).prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });

  test("explains impossible volumes", () => {
    const counts = { Customers: 0, Orders: 500, OrderLines: 499 };
    expect(checkCounts(commerce, counts, 1)).toEqual([
      { table: "Customers", code: "range" },
      { table: "OrderLines", code: "atLeast", other: "Orders" },
    ]);
    expect(checkCounts(domain("finance"), { Invoices: 10, Payments: 11 }, 1)).toEqual([
      { table: "Payments", code: "atMost", other: "Invoices" },
    ]);
    expect(checkCounts(commerce, { Customers: 20_001 }, 1)).toHaveLength(1);
    expect(() => generate({ ...base, counts })).toThrow("Customers: range");
  });
});

test("a missing key stops the generation instead of leaving a hole", () => {
  expect(() => read({ Id: 1 }, "OrderId")).toThrow("OrderId");
  expect(() => read(undefined, "OrderId")).toThrow("OrderId");
});
