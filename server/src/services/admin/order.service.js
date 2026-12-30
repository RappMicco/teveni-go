import mongoose from "mongoose";
import { Order } from "../../models/Order.js";
import { Product } from "../../models/Product.js";
import { StockMovement } from "../../models/StockMovement.js";
import { STOCK_REASONS } from "../../constants/stock.js";
import { AppError } from "../../utils/AppError.js";
import { escapeRegex } from "../../utils/escapeRegex.js";
import { ROLES } from "../../constants/roles.js";
import {
  ORDER_STATUS,
  NEXT_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PAYMENT_NEXT,
} from "../../constants/orders.js";

const LIST_FIELDS =
  "orderNumber customer total status paymentStatus paymentMethod fulfillment createAt";

const CONFLICT_MESSAGE = "This order was just updated by someonle else. Refresh and try again.";

export const listOrders = async ({ page, limit, status, paymentStatus, q }) => {
  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;

  if (q) {
    const text = escapeRegex(q);
    const digits = escapeRegex(q.replace(/[\s-]/g, ""));
    filter.$or = [
      { orderNumber: { $regex: `^${text}`, $options: "i" } },
      { "customer.phone": { $regex: digits } },
      { "customer.name": { $regex: text, $options: "i" } },
    ];
  }

  const [data, total] = await Promise.all([
    Order.find(filter)
      .select(LIST_FIELDS)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const getOrder = async (id) => {
  const order = await Order.findById(id)
    .populate("statusHistory.by", "name")
    .populate("paymentUpdatedBy", "name")
    .lean();

  if (!order) throw new AppError("Order not found.", 404);
  return order;
};

const restoreStock = async (order, userId, session) => {
  const movements = [];

  for (const item of order.items) {
    const { matchedCount } = await Product.updateOne(
      {
        _id: item.productId,
        "variants._id": item.variantId,
      },
      { $inc: { "variants.$.stock": item.quantity } },
      { session },
    );

    if (matchedCount === 0) continue;

    movements.push({
      productId: item.productId,
      variantId: item.variantId,
      change: item.quantity,
      reason: STOCK_REASONS.CANCEL,
      orderId: order._id,
      userId,
    });
  }

  if (movements.length) await StockMovement.insertMany(movements, { session });
};

export const updateStatus = async (id, nextStatus, { userId, note }) => {
  let order;

  await mongoose.connection.transaction(async (session) => {
    const current = await Order.findById(id).session(session);
    if (!current) throw new AppError("Order not found.", 404);

    const allowed = NEXT_STATUS[current.status];
    if (!allowed.includes(nextStatus)) {
      throw new AppError(`Cannot change order from "${current.status}" to "${nextStatus}".`, 409, {
        allowed,
      });
    }

    if (
      nextStatus === ORDER_STATUS.CONFIRMED &&
      current.paymentMethod === PAYMENT_METHOD.GCASH &&
      current.paymentStatus !== PAYMENT_STATUS.PAID
    ) {
      throw new AppError("Verify the Gcash payment before confirming this order.", 409);
    }

    const update = {
      $set: { status: nextStatus },
      $push: { statusHistory: { status: nextStatus, by: userId, note } },
    };

    if (nextStatus === ORDER_STATUS.DELIVERED && current.paymentMethod === PAYMENT_METHOD.CASH) {
      Object.assign(update.$set, {
        paymentStatus: PAYMENT_STATUS.PAID,
        paymentUpdateAt: new Date(),
        paymentUpdatedBy: userId,
      });
    }

    order = await Order.findOneAndUpdate({ _id: id, status: current.status }, update, {
      session,
      returnDocument: "after",
      runValidators: true,
    });
    if (!order) throw new AppError(CONFLICT_MESSAGE, 409);

    if (nextStatus === ORDER_STATUS.CANCELLED) await restoreStock(order, userId, session);
  });

  return order;
};

export const updatePayment = async (id, nextPayment, { userId, role }) => {
  const order = await Order.findById(id);
  if (!order) throw new AppError("Order not found.", 404);

  const allowed = PAYMENT_NEXT[order.paymentStatus];
  if (!allowed.includes(nextPayment)) {
    throw new AppError(
      `Cannot change payment from "${order.paymentStatus}" to "${nextPayment}".`,
      409,
      { allowed },
    );
  }

  if (nextPayment === PAYMENT_STATUS.PAID && order.status === ORDER_STATUS.CANCELLED) {
    throw new AppError("This order is cancelled.", 409);
  }

  if (nextPayment === PAYMENT_STATUS.REFUNDED) {
    if (role !== ROLES.OWNER) throw new AppError("Only the owner can mark refunds.", 403);
    if (order.status !== ORDER_STATUS.CANCELLED) {
      throw new AppError("Only cancelled order can be refunded.", 409);
    }
  }

  const updated = await Order.findOneAndUpdate(
    { _id: id, paymentStatus: order.paymentStatus },
    {
      $set: { paymentStatus: nextPayment, paymentUpdatedAt: new Date(), paymentUpdatedBy: userId },
    },
    { returnDocument: "after", runValidators: true },
  );

  if (!updated) throw new AppError(CONFLICT_MESSAGE, 409);

  return updated;
};
