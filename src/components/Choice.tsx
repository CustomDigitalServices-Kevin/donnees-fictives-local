interface Props<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  testId: string;
  change: (value: T) => void;
}

/** Two or three options read faster as buttons than as a list. */
export function Choice<T extends string>({ label, value, options, testId, change }: Props<T>) {
  return (
    <div className="choice">
      <span className="choice-label">{label}</span>
      <div role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            data-testid={testId + "-" + option.value}
            aria-pressed={option.value === value}
            onClick={() => {
              change(option.value);
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
