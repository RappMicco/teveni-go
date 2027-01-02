import { ChevronLeft, ChevronRight, ImageOff, Minus, Plus } from "lucide-react";
import { statusLabel, paymentStatusLabel } from "../../lib/constants.js";

// Malaking heading na may makapal na linya sa ilalim (gaya ng Figma)
export const PageHeading = ({ title, subtitle, action }) => (
  <div className="mb-8 border-b-4 border-neutral-900 pb-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      {action}
    </div>
    {subtitle && <p className="mt-3 max-w-xl text-sm text-neutral-700 sm:text-base">{subtitle}</p>}
  </div>
);

export const Card = ({ title, action, children, className = "", bodyClass = "p-4 sm:p-5" }) => (
  <section
    className={`bg-surface overflow-hidden rounded-xl border border-neutral-300 ${className}`}
  >
    {title && (
      <header className="bg-sand flex items-center justify-between gap-2 border-b border-neutral-300 px-4 py-3 sm:px-5">
        <h2 className="text-sm font-bold text-neutral-900">{title}</h2>
        {action}
      </header>
    )}
    <div className={bodyClass}>{children}</div>
  </section>
);

export const ProductImage = ({ src, alt, className = "" }) =>
  src ? (
    <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <div className={`bg-sand-light flex items-center justify-center text-neutral-400 ${className}`}>
      <ImageOff className="size-6" aria-hidden />
      <span className="sr-only">{alt}</span>
    </div>
  );

export const QuantityInput = ({ value, onChange, max = 99, min = 1, size = "md" }) => {
  const h = size === "sm" ? "h-8" : "h-10";
  return (
    <div
      className={`inline-flex ${h} bg-surface items-center overflow-hidden rounded-lg border border-neutral-900`}
    >
      <button
        type="button"
        className="flex h-full w-9 items-center justify-center hover:bg-neutral-100 disabled:opacity-30"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="size-4" />
      </button>
      <span className="w-9 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="flex h-full w-9 items-center justify-center hover:bg-neutral-100 disabled:opacity-30"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
};

const STATUS_COLORS = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-neutral-200 text-neutral-600",
};

const PAYMENT_COLORS = {
  unpaid: "bg-red-100 text-red-800",
  paid: "bg-green-100 text-green-800",
  refunded: "bg-neutral-200 text-neutral-600",
};

export const Badge = ({ className = "", children }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${className}`}
  >
    {children}
  </span>
);

export const StatusBadge = ({ status, fulfillment }) => (
  <Badge className={STATUS_COLORS[status]}>{statusLabel(status, fulfillment)}</Badge>
);

export const PaymentBadge = ({ status }) => (
  <Badge className={PAYMENT_COLORS[status]}>{paymentStatusLabel[status] ?? status}</Badge>
);

export const Pagination = ({ page, totalPages, onChange }) => {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
      <button
        type="button"
        className="bg-surface inline-flex h-9 items-center gap-1 rounded-lg border border-neutral-900 px-3 text-sm disabled:opacity-30"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
      >
        <ChevronLeft className="size-4" /> Prev
      </button>
      <span className="px-2 text-sm text-neutral-600">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        className="bg-surface inline-flex h-9 items-center gap-1 rounded-lg border border-neutral-900 px-3 text-sm disabled:opacity-30"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
      >
        Next <ChevronRight className="size-4" />
      </button>
    </nav>
  );
};
