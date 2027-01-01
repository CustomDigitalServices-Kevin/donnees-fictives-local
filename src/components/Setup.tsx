import { domains, limits } from "../core/generate";
import { countries } from "../core/model";
import { profiles } from "../core/people";
import { useLocale } from "../i18n/context";
import { fill, type Form, type Reading } from "../ui/form";
import { Choice } from "./Choice";
import { NumberField } from "./NumberField";

interface Props {
  form: Form;
  reading: Reading;
  update: (change: Partial<Form>) => void;
}

export function Setup({ form, reading, update }: Props) {
  const { t, language } = useLocale();
  return (
    <section aria-labelledby="setup">
      <h2 id="setup">
        <span className="step">1</span>
        {t.setup}
      </h2>
      <div className="fields">
        <label>
          {t.domain}
          <select
            data-testid="domain"
            value={form.domainId}
            onChange={(event) => {
              update({ domainId: event.target.value, counts: {}, hidden: new Set() });
            }}
          >
            {domains.map(({ id, name }) => (
              <option key={id} value={id}>
                {name[language]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.country}
          <select
            data-testid="country"
            value={form.country}
            onChange={(event) => {
              const country = countries.find((item) => item === event.target.value);
              if (country) update({ country });
            }}
          >
            {countries.map((country) => (
              <option key={country} value={country}>
                {profiles[country].name[language]}
              </option>
            ))}
          </select>
        </label>
        <NumberField
          label={t.year}
          value={form.year}
          testId="year"
          error={
            reading.yearOk
              ? undefined
              : fill(t.yearError, { min: limits.minYear, max: limits.maxYear })
          }
          change={(year) => {
            update({ year });
          }}
        />
        <NumberField
          label={t.years}
          value={form.years}
          testId="years"
          hint={t.yearsHint}
          error={reading.yearsOk ? undefined : fill(t.yearsError, { max: limits.years })}
          change={(years) => {
            update({ years });
          }}
        />
        <div className="draw">
          <NumberField
            label={t.seed}
            value={form.seed}
            testId="seed"
            hint={t.seedHint}
            error={
              reading.seedOk
                ? undefined
                : fill(t.seedError, { max: limits.maxSeed.toLocaleString(language) })
            }
            change={(seed) => {
              update({ seed });
            }}
          />
          <button
            type="button"
            data-testid="shuffle"
            onClick={() => {
              update({ seed: String(Math.floor(Math.random() * (limits.maxSeed + 1))) });
            }}
          >
            {t.shuffle}
          </button>
        </div>
        <Choice
          label={t.spread}
          value={form.spread}
          options={[
            { value: "realistic", label: t.spreads.realistic },
            { value: "even", label: t.spreads.even },
          ]}
          testId="spread"
          change={(spread) => {
            update({ spread });
          }}
        />
      </div>
      <p>{t.spreadHints[form.spread]}</p>
      <p>{t.languageHint}</p>
    </section>
  );
}
