import { useMemo } from "react";
import { longFormula, toPowerApps } from "../core/export/powerapps";
import { type Dialect, toSql } from "../core/export/sql";
import { toCsv, toJson } from "../core/export/text";
import { toXlsx } from "../core/export/xlsx";
import { toZip } from "../core/export/zip";
import type { Dataset } from "../core/model";
import { useLocale } from "../i18n/context";
import { CopyButton } from "../ui/CopyButton";
import { downloadBlob, downloadText } from "../ui/download";
import { fill } from "../ui/form";
import { Choice } from "./Choice";

const formats = ["xlsx", "csv", "json", "sql", "powerapps"] as const;
type Format = (typeof formats)[number];
type Mark = "semicolon" | "comma";

export interface ExportChoices {
  format: Format;
  dialect: Dialect;
  /** Null until the user chooses: the mark then follows the language. */
  mark: Mark | null;
}

interface Props {
  dataset: Dataset;
  baseName: string;
  choices: ExportChoices;
  choose: (change: Partial<ExportChoices>) => void;
}

interface File {
  name: string;
  save: (name: string) => void;
}

export function Export({ dataset, baseName, choices, choose }: Props) {
  const { t, language } = useLocale();
  const { format, dialect } = choices;
  const mark = choices.mark ?? (language === "fr" ? "semicolon" : "comma");

  const script = useMemo(() => {
    if (format === "json") return toJson(dataset);
    if (format === "sql") return toSql(dataset, dialect);
    if (format === "powerapps") return toPowerApps(dataset, mark === "comma" ? "," : ";");
    return null;
  }, [dataset, format, dialect, mark]);

  let files: File[];
  if (format === "csv") {
    const all = () =>
      new Map(dataset.tables.map((table) => [table.name + ".csv", toCsv(table, language)]));
    files = [
      {
        name: baseName + ".zip",
        save: (name) => {
          downloadBlob(name, new Blob([toZip(all())], { type: "application/zip" }));
        },
      },
      ...dataset.tables.map((table) => ({
        name: table.name + ".csv",
        save: (name: string) => {
          downloadText(name, toCsv(table, language), "text/csv");
        },
      })),
    ];
  } else if (script === null) {
    const type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    files = [
      {
        name: baseName + ".xlsx",
        save: (name) => {
          downloadBlob(name, new Blob([toXlsx(dataset)], { type }));
        },
      },
    ];
  } else {
    const text = script;
    const extension = format === "powerapps" ? ".txt" : "." + format;
    files = [
      {
        name: baseName + extension,
        save: (name) => {
          // Without this mark, sqlcmd reads the file with the code page of the computer and breaks accents.
          downloadText(name, (format === "sql" && dialect === "sqlserver" ? "\uFEFF" : "") + text);
        },
      },
    ];
  }

  return (
    <section aria-labelledby="export" className="result">
      <h2 id="export">
        <span className="step">4</span>
        {t.export}
      </h2>
      <div className="fields">
        <label>
          {t.format}
          <select
            data-testid="format"
            value={format}
            onChange={(event) => {
              const next = formats.find((item) => item === event.target.value);
              choose({ format: next ?? "xlsx" });
            }}
          >
            {formats.map((item) => (
              <option key={item} value={item}>
                {t.formats[item]}
              </option>
            ))}
          </select>
        </label>
        {format === "sql" && (
          <Choice
            label={t.dialect}
            value={dialect}
            options={[
              { value: "sqlserver", label: t.dialects.sqlserver },
              { value: "standard", label: t.dialects.standard },
            ]}
            testId="dialect"
            change={(next) => {
              choose({ dialect: next });
            }}
          />
        )}
        {format === "powerapps" && (
          <Choice
            label={t.separator}
            value={mark}
            options={[
              { value: "semicolon", label: t.separators.semicolon },
              { value: "comma", label: t.separators.comma },
            ]}
            testId="separator"
            change={(next) => {
              choose({ mark: next });
            }}
          />
        )}
      </div>
      <p>{t.formatHints[format]}</p>
      <div className="tabs">
        {files.map(({ name, save }, index) => (
          <button
            key={name}
            type="button"
            className={index ? undefined : "primary"}
            data-testid="download"
            onClick={() => {
              save(name);
            }}
          >
            {fill(t.download, { name })}
          </button>
        ))}
        {script !== null && <CopyButton text={script} testId="copy" label={t.copyScript} />}
      </div>
      {script !== null && (
        <p data-testid="size">{fill(t.size, { count: script.length.toLocaleString(language) })}</p>
      )}
      {format === "powerapps" && script && script.length > longFormula.characters && (
        <p className="warning" role="status" data-testid="long-formula">
          {t.longFormula}{" "}
          <a href={longFormula.source} target="_blank" rel="noreferrer">
            {t.longFormulaSource}
          </a>
        </p>
      )}
    </section>
  );
}
