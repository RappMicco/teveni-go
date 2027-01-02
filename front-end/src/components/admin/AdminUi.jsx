import { useOutletContext } from "react-router";
import { ROLES } from "../../lib/constants.js";

export const AdminHeader = ({ title, subtitle, action }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const Panel = ({ title, action, children, className = "", bodyClass = "p-4 sm:p-5" }) => (
  <section className={`bg-surface rounded-xl border border-neutral-200 ${className}`}>
    {title && (
      <header className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3 sm:px-5">
        <h2 className="text-sm font-bold">{title}</h2>
        {action}
      </header>
    )}
    <div className={bodyClass}>{children}</div>
  </section>
);

// Tab-like na filter (hal. mga status)
export const FilterTabs = ({ options, value, onChange }) => (
  <div className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist">
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        role="tab"
        aria-selected={value === o.value}
        onClick={() => onChange(o.value)}
        className={`h-9 shrink-0 rounded-lg px-3 text-sm font-medium transition-colors ${
          value === o.value
            ? "bg-neutral-900 text-neutral-50"
            : "bg-surface text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-100"
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

export const useAdminUser = () => {
  const { user, isDark, toggleTheme } = useOutletContext();
  return { user, isOwner: user.role === ROLES.OWNER, isDark, toggleTheme };
};

// On/off switch (hal. Dark mode sa Settings)
export const Switch = ({ checked, onChange, label, description, icon: Icon }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="flex w-full items-center gap-4 rounded-lg text-left"
  >
    {Icon && (
      <span className="bg-brand-50 text-brand-ink rounded-lg p-2">
        <Icon className="size-5" aria-hidden />
      </span>
    )}
    <span className="flex-1">
      <span className="block text-sm font-semibold">{label}</span>
      {description && <span className="block text-xs text-neutral-500">{description}</span>}
    </span>
    <span
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-brand-700" : "bg-neutral-300"}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`}
      />
    </span>
  </button>
);

export const Table = ({ children }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">{children}</table>
  </div>
);

export const Th = ({ children, className = "" }) => (
  <th
    scope="col"
    className={`border-b border-neutral-200 px-4 py-2.5 text-xs font-semibold tracking-wide text-neutral-500 uppercase ${className}`}
  >
    {children}
  </th>
);

export const Td = ({ children, className = "" }) => (
  <td className={`border-b border-neutral-100 px-4 py-3 align-middle ${className}`}>{children}</td>
);
