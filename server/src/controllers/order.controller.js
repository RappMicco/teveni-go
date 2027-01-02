import * as orderService from "../services/order.service.js";
import { notifyNewOrder } from "../services/notification.service.js";

// Walang cost: hindi dapat makita ng customer ang puhunan
const publicItems = (items) =>
  items.map(({ productId, variantId, name, brand, flavor, size, price, quantity, subtotal }) => ({
    productId,
    variantId,
    name,
    brand,
    flavor,
    size,
    price,
    quantity,
    subtotal,
  }));

const toReceipt = (order) => ({
  orderNumber: order.orderNumber,
  status: order.status,
  items: publicItems(order.items),
  fulfillment: order.fulfillment,
  subtotal: order.subtotal,
  deliveryFee: order.deliveryFee,
  total: order.total,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.paymentStatus,
  createdAt: order.createdAt,
});

export const placeOrder = async (req, res) => {
  const order = await orderService.placeOrder(req.body);

  // Walang await: hindi paghihintayin ang customer sa email
  notifyNewOrder(order).catch((err) => console.error("New order email failed:", err.message));

  res.status(201).json({ data: toReceipt(order) });
};

// Ang makikita ng KAHIT SINONG may order number at phone.
// Kaya kaunti lang: walang phone, email, buong address, GCash reference,
// customerId, o ang mga internal na note at pangalan ng admin.
const toTracking = (order) => ({
  orderNumber: order.orderNumber,
  status: order.status,
  placedAt: order.createdAt,
  customerName: order.customer.name.split(" ")[0],
  items: order.items.map(({ name, flavor, size, price, quantity, subtotal }) => ({
    name,
    flavor,
    size,
    price,
    quantity,
    subtotal,
  })),
  fulfillment: order.fulfillment,
  deliveryArea: order.address ? `${order.address.barangay}, ${order.address.city}` : null,
  subtotal: order.subtotal,
  deliveryFee: order.deliveryFee,
  total: order.total,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.paymentStatus,
  timeline: order.statusHistory.map(({ status, at }) => ({ status, at: at ?? null })),
});

export const trackOrder = async (req, res) => {
  const order = await orderService.trackOrder(req.body);
  res.json({ data: toTracking(order) });
};
