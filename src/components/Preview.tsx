import { checkLinks } from "../core/links";
import type { Cell, Column, Dataset } from "../core/model";
import { useLocale } from "../i18n/context";
import { fill } from "../ui/form";

const SHOWN = 8;

interface Props {
  dataset: Dataset;
  /** Id of the table shown: the first one when the domain does not have it. */
  selected: string;
  select: (id: string) => void;
}

export function Preview({ dataset, selected, select }: Props) {
  const { t, language } = useLocale();
  const table = dataset.tables.find(({ id }) => id === selected) ?? dataset.tables[0];
  if (!table) return null;
  const { checked, orphans } = checkLinks(dataset);
  if (orphans) throw Error(`${String(orphans)} orphan keys`);
  const rows = table.rows.slice(0, SHOWN);
  const display = (value: Cell, column: Column) => {
    if (value === null) return <span className="muted">{t.empty}</span>;
    if (typeof value === "boolean") return value ? t.yes : t.no;
    if (typeof value === "number" && column.type === "decimal") {
      return value.toLocaleString(language, { minimumFractionDigits: 2 });
    }
    return String(value);
  };
  return (
    <section aria-labelledby="preview">
      <h2 id="preview">
        <span className="step">3</span>
        {t.preview}
      </h2>
      <p className="review" data-testid="links">
        {fill(t.linked, { count: checked.toLocaleString(language) })}
      </p>
      <div role="group" aria-label={t.previewTable} className="tabs">
        {dataset.tables.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            data-testid={"show-" + id}
            aria-pressed={id === table.id}
            onClick={() => {
              select(id);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="scroll" tabIndex={0} role="region" aria-label={t.preview}>
        <table className="cards" data-testid="preview">
          <caption>
            {fill(t.previewCaption, {
              name: table.name,
              shown: rows.length,
              all: table.rows.length.toLocaleString(language),
            })}
          </caption>
          <thead>
            <tr>
              {table.columns.map(({ name }) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, line) => (
              <tr key={line}>
                {table.columns.map((column, index) => (
                  <td key={column.name} data-label={column.name}>
                    <span>{display(row[index] ?? null, column)}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
