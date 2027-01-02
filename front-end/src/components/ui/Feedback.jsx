import { AlertCircle, CheckCircle2, Info, Loader2 } from "lucide-react";
import { Button } from "./Button.jsx";

export const Spinner = ({ label = "Loading…", className = "" }) => (
  <div
    className={`flex items-center justify-center gap-2 py-16 text-sm text-neutral-500 ${className}`}
  >
    <Loader2 className="size-5 animate-spin" aria-hidden />
    {label}
  </div>
);

const TONES = {
  error: { icon: AlertCircle, cls: "border-red-200 bg-red-50 text-red-800" },
  success: { icon: CheckCircle2, cls: "border-green-200 bg-green-50 text-green-800" },
  info: { icon: Info, cls: "border-brand-100 bg-brand-50 text-brand-ink" },
};

export const Notice = ({ tone = "info", title, children, className = "" }) => {
  const { icon: Icon, cls } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex gap-3 rounded-lg border p-3 text-sm ${cls} ${className}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
      </div>
    </div>
  );
};

export const ErrorState = ({ error, onRetry }) => (
  <div className="py-12 text-center">
    <p className="text-sm text-neutral-600">{error?.message || "Something went wrong."}</p>
    {onRetry && (
      <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
        Try again
      </Button>
    )}
  </div>
);

export const EmptyState = ({ icon: Icon, title, children, action }) => (
  <div className="flex flex-col items-center px-4 py-14 text-center">
    {Icon && (
      <div className="bg-brand-50 text-brand-ink mb-3 rounded-full p-3">
        <Icon className="size-6" aria-hidden />
      </div>
    )}
    <p className="font-semibold text-neutral-900">{title}</p>
    {children && <p className="mt-1 max-w-sm text-sm text-neutral-500">{children}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
