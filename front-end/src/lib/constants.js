// Kapareho ng src/constants/orders.js ng backend
export const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
};

export const NEXT_STATUS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

// Iba ang salita sa pickup: "Ready for pickup" sa halip na "Out for delivery"
export const statusLabel = (status, fulfillment = "delivery") => {
  const pickup = fulfillment === "pickup";
  return (
    {
      pending: "Pending",
      confirmed: "Confirmed",
      shipped: pickup ? "Ready for pickup" : "Out for delivery",
      delivered: pickup ? "Picked up" : "Delivered",
      cancelled: "Cancelled",
    }[status] ?? status
  );
};

export const statusActionLabel = (status, fulfillment = "delivery") => {
  const pickup = fulfillment === "pickup";
  return (
    {
      confirmed: "Confirm order",
      shipped: pickup ? "Mark ready for pickup" : "Mark out for delivery",
      delivered: pickup ? "Mark picked up" : "Mark delivered",
      cancelled: "Cancel order",
    }[status] ?? status
  );
};

export const paymentLabel = { cash: "Cash", gcash: "GCash" };
export const paymentStatusLabel = { unpaid: "Unpaid", paid: "Paid", refunded: "Refunded" };

export const ROLES = { OWNER: "owner", ADMIN: "admin" };
