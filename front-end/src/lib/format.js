const pesoFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

export const peso = (amount) => pesoFormat.format(Number(amount) || 0);

const dateTimeFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const dateFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "short",
  day: "numeric",
});

export const formatDateTime = (value) => (value ? dateTimeFormat.format(new Date(value)) : "—");
export const formatDate = (value) => (value ? dateFormat.format(new Date(value)) : "—");

export const variantLabel = (v) => [v.flavor, v.size].filter(Boolean).join(" · ");

const monthYearFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "short",
  year: "numeric",
});
const fullDateFormat = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "short",
  day: "numeric",
  year: "numeric",
});

export const formatFullDate = (value) => (value ? fullDateFormat.format(new Date(value)) : "—");

// "Best before: Mar 2027" gamit ang PINAKAMALAPIT na expiry ng mga option na may stock.
// Kapag walang expiry na nakalagay, gagamitin ang bestBeforeDays.
export const bestBeforeLabel = (product) => {
  const dates = product.variants
    .filter((v) => v.stock > 0 && v.expiresAt)
    .map((v) => new Date(v.expiresAt))
    .sort((a, b) => a - b);
  if (dates.length) return `Best before: ${monthYearFormat.format(dates[0])}`;
  if (product.bestBeforeDays) return `Best before: ${product.bestBeforeDays} days`;
  return null;
};

// Ilang araw pa bago mag-expire (negatibo = expired na)
export const daysUntil = (value) =>
  value ? Math.ceil((new Date(value) - Date.now()) / (24 * 60 * 60 * 1000)) : null;
