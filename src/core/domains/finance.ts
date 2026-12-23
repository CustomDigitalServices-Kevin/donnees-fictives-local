import { addDays, dayOfYear } from "../date";
import { column, type Context, type Country, type Domain } from "../model";
import { company, currency, person, place } from "../people";
import { anyDay, cents, groupBy, money, say, series, words, read } from "./tools";

const purposes = words(
  "Fournitures=Supplies|Énergie=Energy|Logiciels=Software|Transport=Transport|Entretien=Maintenance|Conseil=Consulting",
);
const methods = words("Virement=Bank transfer|Carte=Card|Prélèvement=Direct debit");
const paid = { fr: "Payée", en: "Paid" };
const late = { fr: "En retard", en: "Overdue" };
const open = { fr: "À payer", en: "Open" };

/** Example rates for training data, not tax advice. */
const taxRates: Record<Country, number> = { FR: 20, GB: 20, US: 0, CA: 5 };

function buildInvoices(context: Context, count: number) {
  const { random, rows, country } = context;
  return series(count, (number) => {
    const date = anyDay(context);
    const net = cents(money(random, 40, 6000));
    const tax = Math.round((net * taxRates[country]) / 100);
    return {
      InvoiceId: number,
      SupplierId: read(random.pick(rows("Suppliers")), "SupplierId"),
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

/** Each payment settles one whole invoice, and no invoice is paid twice. */
function buildPayments(context: Context, count: number) {
  const { random, rows } = context;
  const pool = [...rows("Invoices")];
  return series(count, (number) => {
    const [invoice] = pool.splice(random.int(0, pool.length - 1), 1);
    return {
      PaymentId: number,
      InvoiceId: read(invoice, "InvoiceId"),
      PaymentDate: addDays(String(read(invoice, "InvoiceDate")), random.int(1, 45)),
      Amount: read(invoice, "GrossAmount"),
      PaymentMethod: say(context, methods),
    };
  });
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
