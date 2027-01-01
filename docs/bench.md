# Contrôle des exports

Contrôle du 1er janvier 2027, sur les six domaines, en français (France) et en anglais (Royaume-Uni), aux
volumes proposés par défaut, tirage 1, année 2025, répartition réaliste. Chaque feuille Excel contient bien son tableau.

| Export                             | Moteur                                                    | Résultat                          |
| ---------------------------------- | --------------------------------------------------------- | --------------------------------- |
| Excel                              | Excel 16                                                  | 90 500 cellules, 0 écart          |
| Collections Power Apps, `;` et `,` | Interpréteur Power Fx 1.8.1 de Microsoft                  | 90 500 cellules, 0 écart          |
| SQL standard                       | SQLite de Node.js, clés étrangères actives                | Tout s'insère, aucune clé cassée  |
| SQL Server                         | Analyseur T-SQL de Microsoft (ScriptDom, SQL Server 2022) | 12 scripts sans erreur de syntaxe |

Les CSV en français ont aussi été ouverts dans Excel 16 avec les réglages régionaux français : montants et dates
deviennent des nombres, les téléphones restent des textes, les zéros de tête des codes article sont perdus. Ce
contrôle a porté sur la première ligne de chaque table.

La référence de comparaison est l'export JSON du même tirage.

## Ce qui n'a pas été contrôlé

- Les formules n'ont pas été collées dans Power Apps Studio.
- Les scripts n'ont pas été exécutés sur SQL Server ni sur PostgreSQL : l'analyseur contrôle la syntaxe, pas
  l'exécution.

## Refaire le contrôle

```
npx vitest run src/core/export
dotnet run --project acceptance/Bench
powershell -File acceptance/check-excel.ps1
```

Le premier script écrit les exports dans `acceptance-out`. SQLite est contrôlé par `npm test`.
