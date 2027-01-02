// Aling realtime event ang ipapadala pagkatapos ng isang matagumpay na request.
// Pure function (walang socket, walang database), kaya madaling i-test.
//
// Dalawang "kuwarto" (room):
//   public → lahat ng bukas na browser (customer at admin)
//   admins → naka-login na admin at owner lang
//
// Walang personal na data sa public: "may nagbago" lang ang sinasabi,
// saka kukunin ng browser ang bagong data mula sa API gaya ng dati.

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export const eventsFor = (method, path, status) => {
  if (!MUTATING.has(method) || status >= 400) return [];

  const p = path.replace(/\/+$/, "");

  // Customer: bagong order (nagbago rin ang stock)
  if (method === "POST" && p === "/api/orders") {
    return [
      { room: "admins", event: "orders:changed" },
      { room: "admins", event: "orders:new" }, // para sa abiso sa admin panel
      { room: "public", event: "catalog:changed" },
    ];
  }

  if (p.startsWith("/api/admin/products") || p.startsWith("/api/admin/inventory")) {
    return [{ room: "public", event: "catalog:changed" }];
  }
  if (p.startsWith("/api/admin/categories")) {
    return [{ room: "public", event: "categories:changed" }];
  }
  if (p.startsWith("/api/admin/settings")) {
    return [{ room: "public", event: "settings:changed" }];
  }
  // Pag-cancel ay nagbabalik ng stock, kaya kasama ang catalog
  if (p.startsWith("/api/admin/orders")) {
    return [
      { room: "admins", event: "orders:changed" },
      { room: "public", event: "catalog:changed" },
    ];
  }
  if (p.startsWith("/api/admin/users")) {
    return [{ room: "admins", event: "users:changed" }];
  }
  return [];
};
