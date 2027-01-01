import { column, type Context, type Domain } from "../model";
import { calendar, picker } from "../spread";
import { place } from "../people";
import { numbered, series, text, words, read } from "./tools";

/** French, English, category, then lowest and highest weight in hundredths of a kilogram. */
const items = [
  ["Carton simple", "Single-wall box", "packaging", 10, 150],
  ["Carton double", "Double-wall box", "packaging", 30, 300],
  ["Palette bois", "Wooden pallet", "handling", 800, 2500],
  ["Film étirable", "Stretch film", "packaging", 150, 1600],
  ["Ruban adhésif", "Packing tape", "packaging", 10, 80],
  ["Étiquette", "Label", "packaging", 5, 100],
  ["Bac plastique", "Plastic crate", "handling", 50, 400],
  ["Gants", "Gloves", "safety", 5, 50],
  ["Sangle", "Strap", "handling", 20, 300],
  ["Papier bulle", "Bubble wrap", "packaging", 50, 800],
] as const;
const sizes = words("petit format=small|format moyen=medium|grand format=large");
const categories = {
  packaging: { fr: "Emballage", en: "Packaging" },
  handling: { fr: "Manutention", en: "Handling" },
  safety: { fr: "Protection", en: "Safety" },
};
const directions = { in: { fr: "Entrée", en: "In" }, out: { fr: "Sortie", en: "Out" } };

/** Goods move on working days, more and more before the end of the year. */
const season = { months: [80, 85, 95, 95, 100, 95, 80, 65, 110, 125, 150, 120], weekend: 0.1 };

/** Movements follow the calendar, and a stock never goes below zero. */
function buildMovements(context: Context, count: number) {
  const { random, rows, language } = context;
  const stock = new Map<string, number>();
  const dates = Array.from({ length: count }, calendar(context, season)).sort();
  const site = picker(context, rows("Warehouses"), "light");
  const moved = picker(context, rows("Items"), "medium");
  return series(count, (number) => {
    const warehouse = read(site(), "WarehouseId");
    const item = read(moved(), "ItemId");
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
          const item = items[(number - 1) % items.length];
          if (!item) throw Error("No item");
          const [fr, en, category, light, heavy] = item;
          const step = Math.floor((number - 1) / items.length) % sizes.length;
          const size = text(sizes, step, context.language);
          // Each size takes its third of the range: a large roll is heavier than a small one.
          const third = (heavy - light) / sizes.length;
          return {
            ItemId: number,
            // Leading zeros on purpose: a classic trap when a file is opened in Excel.
            ItemCode: String(number * 37).padStart(6, "0"),
            ItemName: numbered(
              `${{ fr, en }[context.language]}, ${size}`,
              number,
              items.length * sizes.length,
            ),
            Category: categories[category][context.language],
            WeightKg:
              context.random.int(
                Math.ceil(light + third * step),
                Math.floor(light + third * (step + 1)),
              ) / 100,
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
