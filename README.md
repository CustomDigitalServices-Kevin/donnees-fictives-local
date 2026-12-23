# Générateur de données fictives

[English overview](#fake-data-generator)

Créez des tables liées entre elles pour une démonstration ou une formation, dans votre navigateur. Outil
gratuit sous [licence MIT](LICENSE).

1. Choisissez un domaine (commerce, RH, finance, support, logistique ou formation), un pays et une année.
2. Réglez le nombre de lignes de chaque table et les colonnes à garder.
3. Vérifiez l'aperçu, puis exportez en Excel, CSV, JSON, SQL ou collections Power Apps.

Le même numéro de tirage redonne toujours les mêmes données : pratique pour refaire une démonstration.

### Des données cohérentes

- Toutes les clés sont reliées, et l'outil recompte les liens à chaque tirage.
- Le total d'une commande est la somme de ses lignes, une facture n'est payée qu'une fois, un stock ne passe
  jamais sous zéro.
- Les téléphones viennent des plages réservées à la fiction par l'Arcep, l'Ofcom et la NANPA. Les adresses
  mail utilisent `example.com`. Les noms sont tirés au hasard : une ressemblance reste possible.

### Contrôles

Les exports des six domaines ont été relus dans Excel 16, dans l'interpréteur Power Fx de Microsoft et dans
SQLite, et le SQL pour SQL Server par l'analyseur T-SQL de Microsoft. Méthode et résultats :
[docs/bench.md](docs/bench.md). Sources : [docs/sources.md](docs/sources.md).

### Confidentialité

Rien ne quitte votre navigateur : la politique de sécurité de la page interdit les connexions réseau.
Seule la langue de l'interface est mémorisée.

### Limites

- 20 000 lignes au plus par table. Quatre pays : France, Royaume-Uni, États-Unis, Canada.
- Les tirages sont uniformes : pas de saisonnalité ni de client dominant.
- Les taux de taxe sont des exemples, pas un conseil fiscal.
- Les collections n'ont pas été collées dans Power Apps Studio, ni le SQL exécuté sur SQL Server ou PostgreSQL.

### Installation

Node.js 22.12 ou plus récent : `npm ci --ignore-scripts`, `npm run build`, puis `npm run serve:dist` et
`http://127.0.0.1:4187/outils/donnees-fictives/app/`. Contrôles : `npm run verify` et `npm run test:e2e`.

## Fake Data Generator

Create linked tables for a demo or a training course, in your browser. Free, [MIT license](LICENSE).

1. Pick a domain (sales, HR, finance, support, logistics or training), a country and a year.
2. Set the number of rows of each table and the columns to keep.
3. Check the preview, then export to Excel, CSV, JSON, SQL or Power Apps collections.

The same draw number always gives the same data.

### Consistent data

- Every key is linked, and the tool counts the links again on each draw.
- An order adds up its lines, an invoice is paid only once, a stock never goes below zero.
- Phone numbers come from the ranges that Arcep, Ofcom and NANPA reserve for fiction. Email addresses use
  `example.com`. Names are drawn at random, so a match with a real person remains possible.

### Checks

The exports of the six domains were read back in Excel 16, in Microsoft's Power Fx interpreter and in SQLite;
the SQL Server script was checked by Microsoft's T-SQL parser. Method and results:
[docs/bench.md](docs/bench.md). Sources: [docs/sources.md](docs/sources.md).

### Privacy

Nothing leaves your browser: the page's security policy forbids network connections. Only the interface
language is stored.

### Limits

- Up to 20,000 rows per table. Four countries: France, United Kingdom, United States, Canada.
- Draws are uniform: no seasonality, no dominant customer.
- Tax rates are examples, not tax advice.
- The collections were not pasted into Power Apps Studio, and the SQL was not run on SQL Server or PostgreSQL.

## À propos / About

Outil conçu et maintenu par [Kevin Tomas](https://www.custom-digital-services.com/?utm_source=github&utm_medium=readme&utm_campaign=donnees-fictives-local), freelance Power
Platform et IA Microsoft (Custom Digital Services).

Built and maintained by Kevin Tomas, freelance Power Platform and Microsoft AI consultant (Custom Digital
Services).
