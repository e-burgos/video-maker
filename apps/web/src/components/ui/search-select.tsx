import { InputSearcher } from '@e-burgos/tucu-ui';
import type { SelectOption } from '@e-burgos/tucu-ui';

export type SearchSelectOption = {
  value: string;
  name: string;
  description?: string;
};

export type SearchSelectProps = {
  options: readonly SearchSelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder: string;
  noMatchesMessage: string;
  label?: string;
  testId?: string;
  size?: 'sm' | 'md';
};

function pickedOption(option: SelectOption | SelectOption[]): SelectOption | undefined {
  return Array.isArray(option) ? option[0] : option;
}

export function SearchSelect({
  options,
  value,
  onChange,
  ariaLabel,
  placeholder,
  noMatchesMessage,
  label,
  testId,
  size = 'sm',
}: SearchSelectProps) {
  const selected = options.find((option) => option.value === value) ?? null;

  return (
    <InputSearcher
      key={value ?? ''}
      data-testid={testId}
      aria-label={ariaLabel}
      label={label}
      options={options.map((option) => ({ ...option }))}
      initialValue={selected?.name ?? ''}
      onOptionSelect={(option) => {
        const picked = pickedOption(option);
        if (picked !== undefined) {
          onChange(String(picked.value));
        }
      }}
      placeholder={placeholder}
      noMatchesMessage={noMatchesMessage}
      size={size}
    />
  );
}
