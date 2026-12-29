import * as orderService from "../../services/admin/order.service.js";

export const list = async (req, res) => {
  const result = await orderService.listOrders(req.validated.query);
  res.json(result);
};

export const get = async (req, res) => {
  const order = await orderService.getOrder(req.params.id);
  res.json({ data: order });
};

export const updateStatus = async (req, res) => {
  const order = await orderService.updateStatus(req.params.id, req.body.status, {
    userId: req.user.id,
    note: req.body.note,
  });
  res.json({ data: order });
};

export const updatePayment = async (req, res) => {
  const order = await orderService.updatePayment(req.params.id, req.body.paymentStatus, {
    userId: req.user.id,
    role: req.user.role,
  });
  res.json({ data: order });
};
