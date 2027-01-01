import { addDays, byDay, dayOfYear, daysBetween } from "../date";
import { column, type Context, type Country, type Domain, type Row } from "../model";
import { calendar, lastDay, picker, workday } from "../spread";
import { company, currency, person, place } from "../people";
import { cents, groupBy, money, say, series, words, read } from "./tools";

const purposes = words(
  "Fournitures=Supplies|Énergie=Energy|Logiciels=Software|Transport=Transport|Entretien=Maintenance|Conseil=Consulting",
);
const methods = words("Virement=Bank transfer|Carte=Card|Prélèvement=Direct debit");
const paid = { fr: "Payée", en: "Paid" };
const late = { fr: "En retard", en: "Overdue" };
const open = { fr: "À payer", en: "Open" };

/** Example rates for training data, not tax advice. */
const taxRates: Record<Country, number> = { FR: 20, GB: 20, US: 0, CA: 5 };

/** More invoices at the end of each quarter, almost none at weekends. */
const season = { months: [85, 90, 125, 90, 90, 125, 80, 60, 125, 95, 100, 150], weekend: 0.05 };

function buildInvoices(context: Context, count: number) {
  const { random, rows, country } = context;
  const supplier = picker(context, rows("Suppliers"), "strong");
  const dates = Array.from({ length: count }, calendar(context, season)).sort();
  return series(count, (number) => {
    const date = dates[number - 1] ?? "";
    const net = cents(money(random, 40, 6000));
    const tax = Math.round((net * taxRates[country]) / 100);
    return {
      InvoiceId: number,
      SupplierId: read(supplier(), "SupplierId"),
      InvoiceDate: date,
      DueDate: addDays(date, 30),
      Purpose: say(context, purposes),
      Currency: currency(context),
      NetAmount: net / 100,
      TaxRate: taxRates[country],
      TaxAmount: tax / 100,
      GrossAmount: (net + tax) / 100,
      InvoiceStatus: "",
    };
  });
}

/** The oldest invoices are paid first, apart from a few that stay overdue. */
function toPay({ random, rows, spread }: Context, count: number, end: string): Row[] {
  const invoices = rows("Invoices").map((invoice) => {
    const age = daysBetween(String(read(invoice, "InvoiceDate")), end);
    const waiting = random.int(0, 60) + (random.chance(0.05) ? 2000 : 0);
    return { invoice, order: spread === "even" ? random.next() : waiting - age };
  });
  return invoices
    .sort((first, second) => first.order - second.order)
    .slice(0, count)
    .map(({ invoice }) => invoice);
}

/** Each payment settles one whole invoice before the last evening, and no invoice is paid twice. */
function buildPayments(context: Context, count: number) {
  const { random } = context;
  const end = lastDay(context);
  const settled = toPay(context, count, end).map((invoice) => {
    const date = String(read(invoice, "InvoiceDate"));
    const age = daysBetween(date, end);
    const earliest = addDays(date, Math.min(1, age));
    const day = addDays(date, random.int(Math.min(1, age), Math.min(45, age)));
    return { invoice, day: workday(context, day, earliest) };
  });
  return settled
    .sort((first, second) => byDay(first.day, second.day))
    .map(({ invoice, day }, index) => ({
      PaymentId: index + 1,
      InvoiceId: read(invoice, "InvoiceId"),
      PaymentDate: day,
      Amount: read(invoice, "GrossAmount"),
      PaymentMethod: say(context, methods),
    }));
}

function finish({ rows, year, language }: Context) {
  const payments = groupBy(rows("Payments"), "InvoiceId");
  const closing = dayOfYear(year + 1, 0);
  for (const invoice of rows("Invoices")) {
    const status = payments.has(invoice.InvoiceId)
      ? paid
      : String(invoice.DueDate) < closing
        ? late
        : open;
    invoice.InvoiceStatus = status[language];
  }
}

export const finance: Domain = {
  id: "finance",
  name: { fr: "Finance", en: "Finance" },
  finish,
  tables: [
    {
      id: "Suppliers",
      name: { fr: "Fournisseurs", en: "Suppliers" },
      count: 40,
      columns: [
        column("SupplierId", "FournisseurId", "integer", "primary"),
        column("SupplierName", "NomFournisseur"),
        column("ContactEmail", "EmailContact"),
        column("City", "Ville"),
        column("PostalCode", "CodePostal"),
      ],
      build: (context, count) =>
        series(count, (number) => ({
          SupplierId: number,
          SupplierName: `${company(context)} ${String(number)}`,
          ContactEmail: person(context, number).Email,
          ...place(context),
        })),
    },
    {
      id: "Invoices",
      name: { fr: "Factures", en: "Invoices" },
      count: 400,
      columns: [
        column("InvoiceId", "FactureId", "integer", "primary"),
        column("SupplierId", "FournisseurId", "integer", "Suppliers"),
        column("InvoiceDate", "DateFacture", "date"),
        column("DueDate", "DateEcheance", "date"),
        column("Purpose", "Objet"),
        column("Currency", "Devise"),
        column("NetAmount", "MontantHT", "decimal"),
        column("TaxRate", "TauxTaxe", "decimal"),
        column("TaxAmount", "MontantTaxe", "decimal"),
        column("GrossAmount", "MontantTTC", "decimal"),
        column("InvoiceStatus", "StatutFacture"),
      ],
      build: buildInvoices,
    },
    {
      id: "Payments",
      name: { fr: "Paiements", en: "Payments" },
      count: 320,
      atMost: "Invoices",
      columns: [
        column("PaymentId", "PaiementId", "integer", "primary"),
        column("InvoiceId", "FactureId", "integer", "Invoices"),
        column("PaymentDate", "DatePaiement", "date"),
        column("Amount", "Montant", "decimal"),
        column("PaymentMethod", "ModePaiement"),
      ],
      build: buildPayments,
    },
  ],
};
