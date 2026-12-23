import { useState } from "react";
import { toPowerApps } from "../core/export/powerapps";
import { type Dialect, toSql } from "../core/export/sql";
import { toCsv, toJson } from "../core/export/text";
import { toXlsx } from "../core/export/xlsx";
import type { Dataset } from "../core/model";
import { useLocale } from "../i18n/context";
import { CopyButton } from "../ui/CopyButton";
import { downloadBlob, downloadText } from "../ui/download";
import { fill } from "../ui/form";
import { Choice } from "./Choice";

const formats = ["xlsx", "csv", "json", "sql", "powerapps"] as const;
type Format = (typeof formats)[number];
type Mark = "semicolon" | "comma";

interface File {
  name: string;
  save: (name: string) => void;
}

export function Export({ dataset, baseName }: { dataset: Dataset; baseName: string }) {
  const { t, language } = useLocale();
  const [format, setFormat] = useState<Format>("xlsx");
  const [dialect, setDialect] = useState<Dialect>("sqlserver");
  const [chosenMark, setMark] = useState<Mark | null>(null);
  const mark = chosenMark ?? (language === "fr" ? "semicolon" : "comma");

  let script: string | null = null;
  if (format === "json") script = toJson(dataset);
  if (format === "sql") script = toSql(dataset, dialect);
  if (format === "powerapps") script = toPowerApps(dataset, mark === "comma" ? "," : ";");

  let files: File[];
  if (format === "csv") {
    files = dataset.tables.map((table) => ({
      name: table.name + ".csv",
      save: (name) => {
        downloadText(name, toCsv(table, language), "text/csv");
      },
    }));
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
          downloadText(name, text);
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
              setFormat(formats.find((item) => item === event.target.value) ?? "xlsx");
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
            change={setDialect}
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
            change={setMark}
          />
        )}
      </div>
      <p>{t.formatHints[format]}</p>
      <div className="tabs">
        {files.map(({ name, save }) => (
          <button
            key={name}
            type="button"
            className="primary"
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
    </section>
  );
}
