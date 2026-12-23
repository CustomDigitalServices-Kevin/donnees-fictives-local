import { column, type Context, type Domain } from "../model";
import { place } from "../people";
import { anyDay, numbered, say, series, text, words, read } from "./tools";

const items = words(
  "Carton simple=Single-wall box|Carton double=Double-wall box|Palette bois=Wooden pallet|Film étirable=Stretch film|Ruban adhésif=Packing tape|Étiquette=Label|Bac plastique=Plastic crate|Gants=Gloves|Sangle=Strap|Papier bulle=Bubble wrap",
);
const sizes = words("petit format=small|format moyen=medium|grand format=large");
const categories = words("Emballage=Packaging|Manutention=Handling|Protection=Safety");
const directions = { in: { fr: "Entrée", en: "In" }, out: { fr: "Sortie", en: "Out" } };

/** Movements follow the calendar, and a stock never goes below zero. */
function buildMovements(context: Context, count: number) {
  const { random, rows, language } = context;
  const stock = new Map<string, number>();
  const dates = Array.from({ length: count }, () => anyDay(context)).sort();
  return series(count, (number) => {
    const warehouse = read(random.pick(rows("Warehouses")), "WarehouseId");
    const item = read(random.pick(rows("Items")), "ItemId");
    const place = `${String(warehouse)}/${String(item)}`;
    const available = stock.get(place) ?? 0;
    const isOut = available > 0 && random.chance(0.55);
    const quantity = isOut ? random.int(1, available) : random.int(10, 200);
    const left = isOut ? available - quantity : available + quantity;
    stock.set(place, left);
    return {
      MovementId: number,
      WarehouseId: warehouse,
      ItemId: item,
      MovementDate: dates[number - 1] ?? null,
      Direction: directions[isOut ? "out" : "in"][language],
      Quantity: quantity,
      StockAfter: left,
    };
  });
}

export const logistics: Domain = {
  id: "logistics",
  name: { fr: "Logistique", en: "Logistics" },
  tables: [
    {
      id: "Warehouses",
      name: { fr: "Entrepots", en: "Warehouses" },
      count: 4,
      columns: [
        column("WarehouseId", "EntrepotId", "integer", "primary"),
        column("WarehouseCode", "CodeEntrepot"),
        column("City", "Ville"),
        column("PostalCode", "CodePostal"),
      ],
      build: (context, count) =>
        series(count, (number) => ({
          WarehouseId: number,
          WarehouseCode: "W" + String(number).padStart(3, "0"),
          ...place(context),
        })),
    },
    {
      id: "Items",
      name: { fr: "Articles", en: "Items" },
      count: 30,
      columns: [
        column("ItemId", "ArticleId", "integer", "primary"),
        column("ItemCode", "CodeArticle"),
        column("ItemName", "NomArticle"),
        column("Category", "Categorie"),
        column("WeightKg", "PoidsKg", "decimal"),
      ],
      build: (context, count) =>
        series(count, (number) => {
          const size = text(sizes, Math.floor((number - 1) / items.length), context.language);
          return {
            ItemId: number,
            // Leading zeros on purpose: a classic trap when a file is opened in Excel.
            ItemCode: String(number * 37).padStart(6, "0"),
            ItemName: numbered(
              `${text(items, number - 1, context.language)}, ${size}`,
              number,
              items.length * sizes.length,
            ),
            Category: say(context, categories),
            WeightKg: context.random.int(5, 2500) / 100,
          };
        }),
    },
    {
      id: "Movements",
      name: { fr: "Mouvements", en: "Movements" },
      count: 1000,
      columns: [
        column("MovementId", "MouvementId", "integer", "primary"),
        column("WarehouseId", "EntrepotId", "integer", "Warehouses"),
        column("ItemId", "ArticleId", "integer", "Items"),
        column("MovementDate", "DateMouvement", "date"),
        column("Direction", "Sens"),
        column("Quantity", "Quantite", "integer"),
        column("StockAfter", "StockApres", "integer"),
      ],
      build: buildMovements,
    },
  ],
};
