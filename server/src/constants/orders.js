export const ORDER_STATUS = Object.freeze({
  PENDING: "pending",
  CONFIRMED: "confirmed",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
});

export const ORDER_STATUS_LIST = Object.values(ORDER_STATUS);

export const NEXT_STATUS = Object.freeze({
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: [],
});

export const FULFILLMENT = Object.freeze({ DELIVERY: "delivery", PICKUP: "pickup" });
export const FULFILLMENT_LIST = Object.values(FULFILLMENT);

export const PAYMENT_METHOD = Object.freeze({ CASH: "cash", GCASH: "gcash" });
export const PAYMENT_METHOD_LIST = Object.values(PAYMENT_METHOD);

export const PAYMENT_STATUS = Object.freeze({
  UNPAID: "unpaid",
  PAID: "paid",
  REFUNDED: "refunded",
});

export const PAYMENT_NEXT = Object.freeze({
  [PAYMENT_STATUS.UNPAID]: [PAYMENT_STATUS.PAID],
  [PAYMENT_STATUS.PAID]: [PAYMENT_STATUS.UNPAID, PAYMENT_STATUS.REFUNDED],
  [PAYMENT_STATUS.REFUNDED]: [],
});

export const PAYMENT_STATUS_LIST = Object.values(PAYMENT_STATUS);

export const MAX_ITEMS_PER_ORDER = 20;
export const MAX_QTY_PET_ITEM = 50;
