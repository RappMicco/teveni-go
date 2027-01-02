import { Link } from "react-router";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 disabled:bg-brand-700/50",
  outline: "border border-neutral-900 bg-surface text-neutral-900 hover:bg-neutral-100",
  ghost: "text-neutral-700 hover:bg-neutral-900/5",
  danger: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-600/50",
  soft: "bg-brand-50 text-brand-ink hover:bg-brand-100",
};

const SIZES = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export const buttonClass = ({
  variant = "primary",
  size = "md",
  full = false,
  className = "",
} = {}) =>
  [
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors",
    "disabled:cursor-not-allowed",
    VARIANTS[variant],
    SIZES[size],
    full ? "w-full" : "",
    className,
  ].join(" ");

export const Button = ({ variant, size, full, loading, className, children, ...props }) => (
  <button
    type="button"
    className={buttonClass({ variant, size, full, className })}
    disabled={loading || props.disabled}
    {...props}
  >
    {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
    {children}
  </button>
);

export const ButtonLink = ({ variant, size, full, className, ...props }) => (
  <Link className={buttonClass({ variant, size, full, className })} {...props} />
);
