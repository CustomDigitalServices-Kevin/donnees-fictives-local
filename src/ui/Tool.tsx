import { useMemo, useState } from "react";
import { Export, type ExportChoices } from "../components/Export";
import { Preview } from "../components/Preview";
import { Setup } from "../components/Setup";
import { Tables } from "../components/Tables";
import { generate, type Settings } from "../core/generate";
import { useLocale } from "../i18n/context";
import { type Form, initialForm, readForm } from "./form";
import "./tool.css";

function fileName({ domain, country, year, years }: Settings) {
  const first = years > 1 ? `${String(year - years + 1)}-` : "";
  return `${domain.id}-${country}-${first}${String(year)}`;
}

export function Tool() {
  const { language } = useLocale();
  const [form, setForm] = useState(() => initialForm(language, new Date()));
  // Kept here: the preview and the export disappear while a field is empty or wrong.
  const [selected, select] = useState("");
  const [choices, setChoices] = useState<ExportChoices>({
    format: "xlsx",
    dialect: "sqlserver",
    mark: null,
  });
  function update(change: Partial<Form>) {
    setForm((current) => ({ ...current, ...change }));
  }
  const { reading, dataset } = useMemo(() => {
    const result = readForm(form, language);
    return { reading: result, dataset: result.settings && generate(result.settings) };
  }, [form, language]);
  const settings = reading.settings;
  return (
    <>
      <Setup form={form} reading={reading} update={update} />
      <Tables form={form} reading={reading} update={update} />
      {settings && dataset && (
        <>
          <Preview dataset={dataset} selected={selected} select={select} />
          <Export
            dataset={dataset}
            baseName={fileName(settings)}
            choices={choices}
            choose={(change) => {
              setChoices((current) => ({ ...current, ...change }));
            }}
          />
        </>
      )}
    </>
  );
}
