import { type CountProblem, countOf, limits } from "../core/generate";
import type { TableSpec } from "../core/model";
import { useLocale } from "../i18n/context";
import { fill, type Form, type Reading } from "../ui/form";
import { NumberField } from "./NumberField";

interface Props {
  form: Form;
  reading: Reading;
  update: (change: Partial<Form>) => void;
}

function Columns({ table, form, update }: Omit<Props, "reading"> & { table: TableSpec }) {
  const { t, language } = useLocale();
  const ids = table.columns.map(({ id }) => `${table.id}.${id}`);
  const kept = ids.filter((id) => !form.hidden.has(id)).length;
  function toggle(id: string) {
    const hidden = new Set(form.hidden);
    if (!hidden.delete(id)) hidden.add(id);
    update({ hidden });
  }
  return (
    <details>
      <summary data-testid={"columns-" + table.id}>
        {fill(t.keptColumns, { kept, all: ids.length })}
      </summary>
      {table.columns.map(({ id, name, key }, index) => (
        <label className="check" key={id}>
          <input
            type="checkbox"
            data-testid={`column-${table.id}-${id}`}
            checked={!form.hidden.has(ids[index] ?? "")}
            disabled={key !== undefined}
            onChange={() => {
              toggle(ids[index] ?? "");
            }}
          />
          {name[language]}
          {key !== undefined && ` (${t.key})`}
        </label>
      ))}
    </details>
  );
}

export function Tables({ form, reading, update }: Props) {
  const { t, language } = useLocale();
  const { domain, problems } = reading;
  function explain(problem: CountProblem | undefined) {
    if (!problem) return undefined;
    const other =
      problem.code === "range" ? null : domain.tables.find(({ id }) => id === problem.other);
    return fill(t.problems[problem.code], {
      max: (problem.code === "perYear" ? problem.max : limits.rowsPerTable).toLocaleString(
        language,
      ),
      other: other?.name[language] ?? "",
    });
  }
  return (
    <section aria-labelledby="tables">
      <h2 id="tables">
        <span className="step">2</span>
        {t.tables}
      </h2>
      <div className="tables">
        {domain.tables.map((table) => (
          <fieldset key={table.id}>
            <legend>{table.name[language]}</legend>
            <NumberField
              label={t.rows}
              value={form.counts[table.id] ?? String(countOf(table, {}))}
              testId={"count-" + table.id}
              error={explain(problems.find((problem) => problem.table === table.id))}
              change={(value) => {
                update({ counts: { ...form.counts, [table.id]: value } });
              }}
            />
            <Columns table={table} form={form} update={update} />
          </fieldset>
        ))}
      </div>
      <p>{t.keyHint}</p>
    </section>
  );
}
