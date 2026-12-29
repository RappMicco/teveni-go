import * as orderService from "../services/order.service.js";

const toReceipt = (order) => ({
  orderNumber: order.orderNumber,
  status: order.status,
  items: order.items,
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
  res.status(201).json({ data: toReceipt(order) });
};
