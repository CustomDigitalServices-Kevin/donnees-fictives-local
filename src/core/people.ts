import type { Context, Country, Row } from "./model";

interface Place {
  city: string;
  postalCode: string;
}

interface Profile {
  name: { fr: string; en: string };
  currency: string;
  first: readonly string[];
  last: readonly string[];
  places: readonly Place[];
  phone: (context: Context) => string;
}

const pad = (value: number, width: number) => String(value).padStart(width, "0");
const places = (text: string) =>
  text.split("|").map((item) => {
    const [city = "", postalCode = ""] = item.split(":");
    return { city, postalCode };
  });

const frenchFirst =
  "Camille Louis Emma Hugo Léa Jules Chloé Arthur Manon Nathan Inès Gabriel Sarah Raphaël Jade Adam Zoé Paul Lucie Théo Alice Maël Élise Noé Clara Sacha Anaïs Rayan Margaux Yanis".split(
    " ",
  );
const englishFirst =
  "Olivia Liam Emma Noah Ava James Sophia Lucas Mia Henry Grace Oliver Chloe Jack Ella Daniel Ruby Samuel Hannah Owen Aisha Ryan Maya Ethan Zoe Adam Lily Isaac Nora Leo".split(
    " ",
  );
const frenchLast =
  "Martin Bernard Petit Robert Durand Moreau Laurent Simon Lefèvre Garcia Roux Fournier Girard Bonnet Lambert Fontaine Rousseau Vincent Muller Mercier Blanc Guérin Boyer Chevalier Gauthier Perrin Renaud Haddad Diallo Nguyen".split(
    " ",
  );
const englishLast =
  "Smith Jones Taylor Brown Williams Wilson Johnson Davies Patel Wright Walker White Edwards Green Hall Wood Harris Clarke Jackson Turner Hill Cooper Ward Morris Moore Khan Lee Baker Allen Scott".split(
    " ",
  );

/** Phone numbers come only from the ranges reserved for fiction, see docs/sources.md. */
export const profiles: Record<Country, Profile> = {
  FR: {
    name: { fr: "France", en: "France" },
    currency: "EUR",
    first: frenchFirst,
    last: frenchLast,
    places: places(
      "Lyon:69003|Nantes:44000|Lille:59000|Bordeaux:33000|Rennes:35000|Strasbourg:67000|Toulouse:31000|Grenoble:38000|Dijon:21000|Tours:37000|Angers:49000|Metz:57000",
    ),
    phone: ({ random }) => {
      const root = random.pick(["01 99 00", "02 61 91", "03 53 01", "04 65 71", "05 36 49"]);
      return `${random.chance(0.5) ? "06 39 98" : root} ${pad(random.int(0, 99), 2)} ${pad(random.int(0, 99), 2)}`;
    },
  },
  GB: {
    name: { fr: "Royaume-Uni", en: "United Kingdom" },
    currency: "GBP",
    first: englishFirst,
    last: englishLast,
    places: places(
      "Leeds:LS1|Bristol:BS1|Cardiff:CF10|Glasgow:G1|Sheffield:S1|Norwich:NR1|Exeter:EX1|York:YO1|Derby:DE1|Oxford:OX1",
    ),
    phone: ({ random }) => {
      return (random.chance(0.5) ? "07700 900" : "01632 960") + pad(random.int(0, 999), 3);
    },
  },
  US: {
    name: { fr: "États-Unis", en: "United States" },
    currency: "USD",
    first: englishFirst,
    last: englishLast,
    places: places(
      "Austin:78701|Denver:80202|Portland:97204|Columbus:43215|Raleigh:27601|Omaha:68102|Tucson:85701|Boise:83702|Madison:53703|Albany:12207",
    ),
    phone: ({ random }) => {
      const area = random.pick(["512", "303", "503", "614", "919", "402", "520", "208"]);
      return `(${area}) 555-01${pad(random.int(0, 99), 2)}`;
    },
  },
  CA: {
    name: { fr: "Canada", en: "Canada" },
    currency: "CAD",
    first: [...frenchFirst.slice(0, 12), ...englishFirst.slice(0, 18)],
    last: [...frenchLast.slice(0, 12), ...englishLast.slice(0, 18)],
    places: places(
      "Ottawa:K1P|Gatineau:J8X|Québec:G1R|Montréal:H2Y|Halifax:B3J|Winnipeg:R3C|Calgary:T2P|Moncton:E1C|Regina:S4P|Kingston:K7L",
    ),
    phone: ({ random }) => {
      const area = random.pick(["613", "819", "418", "514", "902", "204", "403", "506"]);
      return `(${area}) 555-01${pad(random.int(0, 99), 2)}`;
    },
  },
};

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

/** The number keeps addresses unique; example.com can never belong to anyone (RFC 2606). */
export function person(context: Context, number: number) {
  const { first, last } = profiles[context.country];
  const firstName = context.random.pick(first);
  const lastName = context.random.pick(last);
  return {
    FirstName: firstName,
    LastName: lastName,
    Email: `${fold(firstName)}.${fold(lastName)}${String(number)}@example.com`,
  } satisfies Row;
}

export function place({ random, country }: Context) {
  const { city, postalCode } = random.pick(profiles[country].places);
  return { City: city, PostalCode: postalCode } satisfies Row;
}

export function phone(context: Context) {
  return profiles[context.country].phone(context);
}

export function currency({ country }: Context) {
  return profiles[country].currency;
}

export function company({ random, language }: Context) {
  const words = "Alizé Boréal Cobalt Delta Émeraude Fjord Granit Horizon Indigo Jaspe Kaolin Lumen";
  const word = random.pick(words.split(" "));
  const kinds = {
    fr: ["Ateliers", "Comptoir", "Groupe", "Maison", "Services", "Solutions"],
    en: ["Group", "Partners", "Services", "Supplies", "Trading", "Works"],
  };
  const kind = random.pick(kinds[language]);
  return language === "fr" ? `${kind} ${word}` : `${word} ${kind}`;
}
