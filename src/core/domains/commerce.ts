import { column, type Context, type Domain, type Row } from "../model";
import { company, currency, person, phone, place, profiles } from "../people";
import { anyDay, cents, groupBy, money, say, series, share, text, words, read } from "./tools";

const products = words(
  "Agenda=Diary|Bouteille isotherme=Insulated bottle|Bureau réglable=Standing desk|Carnet=Notebook|Casque audio=Headset|Chaise de bureau=Office chair|Clavier=Keyboard|Écran 27 pouces=27-inch monitor|Lampe de bureau=Desk lamp|Sac à dos=Backpack|Souris=Mouse|Station d'accueil=Docking station|Stylo=Pen|Support mural=Wall mount|Tableau blanc=Whiteboard|Tapis de souris=Mouse pad",
);
const ranges = words("Essentiel=Basic|Confort=Comfort|Pro=Pro|Compact=Compact|Plus=Plus");
const categories = words(
  "Bureau=Office|Informatique=Computing|Mobilier=Furniture|Accessoires=Accessories",
);
const statuses = words(
  "Livrée=Delivered|Expédiée=Shipped|En préparation=Processing|Annulée=Cancelled",
);

function buildLines(context: Context, count: number) {
  const { random, rows } = context;
  const parents = share(random, rows("Orders"), count);
  return series(count, (number) => {
    const product = random.pick(rows("Products"));
    const quantity = random.int(1, 8);
    const price = Number(product.UnitPrice);
    return {
      OrderLineId: number,
      OrderId: read(parents[number - 1], "OrderId"),
      ProductId: read(product, "ProductId"),
      Quantity: quantity,
      UnitPrice: price,
      LineAmount: (quantity * cents(price)) / 100,
    };
  });
}

function finish({ rows }: Context) {
  const lines = groupBy(rows("OrderLines"), "OrderId");
  for (const order of rows("Orders")) {
    const total = (lines.get(order.OrderId) ?? []).reduce(
      (sum, row) => sum + cents(row.LineAmount),
      0,
    );
    order.TotalAmount = total / 100;
  }
}

const byDate = (first: Row, second: Row) =>
  String(first.OrderDate).localeCompare(String(second.OrderDate));

export const commerce: Domain = {
  id: "commerce",
  name: { fr: "Commerce", en: "Sales" },
  finish,
  tables: [
    {
      id: "Customers",
      name: { fr: "Clients", en: "Customers" },
      count: 100,
      columns: [
        column("CustomerId", "ClientId", "integer", "primary"),
        column("FirstName", "Prenom"),
        column("LastName", "Nom"),
        column("Company", "Societe"),
        column("Email", "Email"),
        column("Phone", "Telephone"),
        column("City", "Ville"),
        column("PostalCode", "CodePostal"),
        column("Country", "Pays"),
      ],
      build: (context, count) =>
        series(count, (number) => ({
          CustomerId: number,
          ...person(context, number),
          Company: context.random.chance(0.7) ? company(context) : null,
          Phone: phone(context),
          ...place(context),
          Country: profiles[context.country].name[context.language],
        })),
    },
    {
      id: "Products",
      name: { fr: "Produits", en: "Products" },
      count: 40,
      columns: [
        column("ProductId", "ProduitId", "integer", "primary"),
        column("ProductName", "NomProduit"),
        column("Category", "Categorie"),
        column("UnitPrice", "PrixUnitaire", "decimal"),
      ],
      build: (context, count) =>
        series(count, (number) => {
          const range = text(ranges, Math.floor((number - 1) / products.length), context.language);
          return {
            ProductId: number,
            ProductName: `${text(products, number - 1, context.language)} ${range}`,
            Category: say(context, categories),
            UnitPrice: money(context.random, 4, 450),
          };
        }),
    },
    {
      id: "Orders",
      name: { fr: "Commandes", en: "Orders" },
      count: 500,
      columns: [
        column("OrderId", "CommandeId", "integer", "primary"),
        column("CustomerId", "ClientId", "integer", "Customers"),
        column("OrderDate", "DateCommande", "date"),
        column("OrderStatus", "StatutCommande"),
        column("Currency", "Devise"),
        column("TotalAmount", "MontantTotal", "decimal"),
      ],
      build: (context, count) =>
        series(count, () => ({
          CustomerId: read(context.random.pick(context.rows("Customers")), "CustomerId"),
          OrderDate: anyDay(context),
          OrderStatus: say(context, statuses),
          Currency: currency(context),
          TotalAmount: 0,
        }))
          .sort(byDate)
          .map((row, index) => ({ OrderId: index + 1, ...row })),
    },
    {
      id: "OrderLines",
      name: { fr: "LignesCommande", en: "OrderLines" },
      count: 2000,
      atLeast: "Orders",
      columns: [
        column("OrderLineId", "LigneId", "integer", "primary"),
        column("OrderId", "CommandeId", "integer", "Orders"),
        column("ProductId", "ProduitId", "integer", "Products"),
        column("Quantity", "Quantite", "integer"),
        column("UnitPrice", "PrixUnitaire", "decimal"),
        column("LineAmount", "MontantLigne", "decimal"),
      ],
      build: buildLines,
    },
  ],
};
