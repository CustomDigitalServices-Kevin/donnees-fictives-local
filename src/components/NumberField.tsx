interface Props {
  label: string;
  value: string;
  testId: string;
  error?: string | undefined;
  hint?: string;
  change: (value: string) => void;
}

export function NumberField({ label, value, testId, error, hint, change }: Props) {
  const note = testId + "-note";
  const text = error ?? hint;
  return (
    <div className="number">
      <label>
        {label}
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          data-testid={testId}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={text ? note : undefined}
          onChange={(event) => {
            change(event.target.value);
          }}
        />
      </label>
      {text && (
        <small id={note} className={error ? "field-error" : undefined}>
          {text}
        </small>
      )}
    </div>
  );
}
