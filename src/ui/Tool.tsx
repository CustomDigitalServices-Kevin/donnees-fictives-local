import { useMemo, useState } from "react";
import { Export } from "../components/Export";
import { Preview } from "../components/Preview";
import { Setup } from "../components/Setup";
import { Tables } from "../components/Tables";
import { generate } from "../core/generate";
import { useLocale } from "../i18n/context";
import { type Form, initialForm, readForm } from "./form";
import "./tool.css";

export function Tool() {
  const { language } = useLocale();
  const [form, setForm] = useState(() => initialForm(language, new Date().getFullYear()));
  function update(change: Partial<Form>) {
    setForm((current) => ({ ...current, ...change }));
  }
  const { reading, dataset } = useMemo(() => {
    const result = readForm(form, language);
    return { reading: result, dataset: result.settings && generate(result.settings) };
  }, [form, language]);
  return (
    <>
      <Setup form={form} reading={reading} update={update} />
      <Tables form={form} reading={reading} update={update} />
      {dataset && (
        <>
          <Preview dataset={dataset} />
          <Export
            dataset={dataset}
            baseName={`${reading.domain.id}-${form.country}-${form.year.trim()}`}
          />
        </>
      )}
    </>
  );
}
