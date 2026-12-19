import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

interface BaseProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
}

function Wrapper({
  id,
  label,
  error,
  hint,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
        {required && (
          <span className="ml-1 text-rose-300" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-[11px] leading-relaxed text-dim">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ id, label, value, onChange, error, hint, required, disabled, placeholder, type = 'text' }: BaseProps & { type?: 'text' | 'email' | 'url' | 'number' }) {
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required}>
      <input
        id={id}
        type={type}
        className="field-input"
        value={value}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </Wrapper>
  );
}

export function TextArea({ id, label, value, onChange, error, hint, required, disabled, placeholder, rows = 3 }: BaseProps & { rows?: number }) {
  return (
    <Wrapper id={id} label={label} error={error} hint={hint} required={required}>
      <textarea
        id={id}
        rows={rows}
        className="field-input resize-y"
        value={value}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </Wrapper>
  );
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  error,
  hint,
  disabled,
}: BaseProps & { options: Array<{ value: string; label: string }> }) {
  return (
    <Wrapper id={id} label={label} error={error} hint={hint}>
      <select
        id={id}
        className="field-input"
        value={value}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-slate-900">
            {option.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

export function CheckboxField({
  id,
  label,
  checked,
  onChange,
  hint,
  disabled,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-700/50 bg-slate-950/40 p-3.5">
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-sky-400"
        checked={checked}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.checked)}
      />
      <label htmlFor={id} className="cursor-pointer select-none">
        <span className="block text-sm font-medium text-mist">{label}</span>
        {hint && (
          <span id={`${id}-hint`} className="mt-0.5 block text-[11px] leading-relaxed text-dim">
            {hint}
          </span>
        )}
      </label>
    </div>
  );
}

/** Resolves a field error, including nested keys like `technologies[0]`. */
export function errorFor(errors: Record<string, string>, field: string): string | undefined {
  if (errors[field]) {
    return errors[field];
  }
  const nested = Object.keys(errors).find((key) => key.startsWith(`${field}[`) || key.startsWith(`${field}.`));
  return nested ? errors[nested] : undefined;
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) {
    return null;
  }
  return (
    <p role="alert" className={cn('rounded-lg border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-100')}>
      {message}
    </p>
  );
}
