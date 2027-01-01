# Générateur de données fictives

[English overview](#fake-data-generator)

Créez des tables liées entre elles pour une démonstration ou une formation, dans votre navigateur. Outil
gratuit sous [licence MIT](LICENSE).

1. Choisissez un domaine (commerce, RH, finance, support, logistique ou formation), un pays et une à cinq années.
2. Réglez le nombre de lignes de chaque table et les colonnes à garder.
3. Vérifiez l'aperçu, puis exportez en Excel, CSV, JSON, SQL ou collections Power Apps.

Le même numéro de tirage redonne toujours les mêmes données : pratique pour refaire une démonstration.

### Des données cohérentes

- Toutes les clés sont reliées, et l'outil recompte les liens à chaque tirage.
- Le total d'une commande est la somme de ses lignes, une facture n'est payée qu'une fois, un stock ne passe
  jamais sous zéro.
- Rien n'est daté après le 31 décembre de la dernière année, sauf l'échéance d'une facture. Un employé n'est
  jamais absent deux fois le même jour.
- La répartition réaliste ajoute des saisons, des jours de travail, 8 % de croissance par an et quelques
  clients, produits ou fournisseurs importants. La répartition uniforme donne la même chance à chaque
  jour, client, produit et statut de commande.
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
- Les saisons et les poids de la répartition réaliste sont des choix d'illustration, pas des statistiques.
- Au plus 12 absences par employé et par an.
- Dans un CSV ouvert par double-clic, Excel retire les zéros de tête des codes article (`000037`). Le classeur
  Excel les garde.
- Les CSV en français ont été ouverts dans un Excel français. Ceux en anglais n'ont pas été ouverts dans un
  Excel anglais.
- Les taux de taxe sont des exemples, pas un conseil fiscal.
- Avec `sqlcmd`, ajoutez `-f 65001` pour lire le fichier SQL en UTF-8 et garder les accents.
- Le classeur a été relu dans Excel, pas connecté à Power Apps ni à Power Automate.
- Les collections n'ont pas été collées dans Power Apps Studio, ni le SQL exécuté sur SQL Server ou PostgreSQL.

### Installation

Node.js 22.12 ou plus récent : `npm ci --ignore-scripts`, `npm run build`, puis `npm run serve:dist` et
`http://127.0.0.1:4187/outils/donnees-fictives/app/`. Contrôles : `npm run verify` et `npm run test:e2e`.

## Fake Data Generator

Create linked tables for a demo or a training course, in your browser. Free, [MIT license](LICENSE).

1. Pick a domain (sales, HR, finance, support, logistics or training), a country and one to five years.
2. Set the number of rows of each table and the columns to keep.
3. Check the preview, then export to Excel, CSV, JSON, SQL or Power Apps collections.

The same draw number always gives the same data.

### Consistent data

- Every key is linked, and the tool counts the links again on each draw.
- An order adds up its lines, an invoice is paid only once, a stock never goes below zero.
- Nothing is dated after 31 December of the last year, except the due date of an invoice. An employee is never
  absent twice on the same day.
- The realistic distribution adds seasons, working days, 8% growth a year and a few large customers, products or
  suppliers. The even one gives every day, customer, product and order status the same chance.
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
- The seasons and weights of the realistic distribution are illustrative choices, not statistics.
- At most 12 leaves per employee and per year.
- When a CSV file is opened with a double-click, Excel drops the leading zeros of item codes (`000037`). The
  Excel workbook keeps them.
- The French CSV files were opened in a French Excel. The English ones were not opened in an English Excel.
- Tax rates are examples, not tax advice.
- With `sqlcmd`, add `-f 65001` to read the SQL file as UTF-8 and keep the accents.
- The workbook was read back in Excel, not connected to Power Apps or Power Automate.
- The collections were not pasted into Power Apps Studio, and the SQL was not run on SQL Server or PostgreSQL.

### Setup

Node.js 22.12 or later: `npm ci --ignore-scripts`, `npm run build`, then `npm run serve:dist` and
`http://127.0.0.1:4187/outils/donnees-fictives/app/`. Checks: `npm run verify` and `npm run test:e2e`.

## À propos / About

Version en ligne / Try it online:
[custom-digital-services.com/outils/donnees-fictives](https://www.custom-digital-services.com/outils/donnees-fictives/?utm_source=github&utm_medium=readme&utm_campaign=donnees-fictives-local).

Outil conçu et maintenu par [Kevin Tomas](https://www.custom-digital-services.com/?utm_source=github&utm_medium=readme&utm_campaign=donnees-fictives-local), freelance Power
Platform et IA Microsoft (Custom Digital Services).

Built and maintained by Kevin Tomas, freelance Power Platform and Microsoft AI consultant (Custom Digital
Services).
