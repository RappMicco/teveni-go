import { useId } from "react";

const inputBase =
  "w-full rounded-lg border bg-surface px-3 text-sm text-neutral-900 placeholder:text-neutral-400 " +
  "transition-colors focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20 " +
  "disabled:bg-neutral-100";

const borderFor = (error) => (error ? "border-red-500" : "border-neutral-300");

// Label + input + error sa iisang lugar. Ang id ang nag-uugnay sa label at sa error (accessibility).
export const Field = ({ label, error, hint, required, children, className = "" }) => {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-neutral-800">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </label>
      )}
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": `${id}-msg` })}
      {(error || hint) && (
        <p
          id={`${id}-msg`}
          className={`mt-1 text-xs ${error ? "text-red-600" : "text-neutral-500"}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
};

export const TextInput = ({ label, error, hint, required, className, ...props }) => (
  <Field label={label} error={error} hint={hint} required={required} className={className}>
    {(a11y) => <input className={`${inputBase} ${borderFor(error)} h-11`} {...a11y} {...props} />}
  </Field>
);

export const TextArea = ({ label, error, hint, required, className, rows = 3, ...props }) => (
  <Field label={label} error={error} hint={hint} required={required} className={className}>
    {(a11y) => (
      <textarea
        rows={rows}
        className={`${inputBase} ${borderFor(error)} py-2.5`}
        {...a11y}
        {...props}
      />
    )}
  </Field>
);

export const Select = ({ label, error, hint, required, className, children, ...props }) => (
  <Field label={label} error={error} hint={hint} required={required} className={className}>
    {(a11y) => (
      <select className={`${inputBase} ${borderFor(error)} h-11`} {...a11y} {...props}>
        {children}
      </select>
    )}
  </Field>
);

export const Checkbox = ({ label, className = "", ...props }) => (
  <label className={`inline-flex cursor-pointer items-center gap-2 text-sm ${className}`}>
    <input type="checkbox" className="accent-brand-700 size-4" {...props} />
    {label}
  </label>
);
