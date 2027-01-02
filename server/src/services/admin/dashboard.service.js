import { Order } from "../../models/Order.js";
import { Product } from "../../models/Product.js";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from "../../constants/orders.js";

const TZ = "Asia/Manila";
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000; // UTC+8, walang daylight saving sa Pilipinas
const DAY_MS = 24 * 60 * 60 * 1000;

// Simula ng araw at buwan AYON SA ORAS SA PILIPINAS, bilang Date (UTC)
const startOfManilaDay = (date) => {
  const local = new Date(date.getTime() + MANILA_OFFSET_MS);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - MANILA_OFFSET_MS);
};

const startOfManilaMonth = (date) => {
  const local = new Date(date.getTime() + MANILA_OFFSET_MS);
  local.setUTCDate(1);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - MANILA_OFFSET_MS);
};

const manilaDateKey = (date) =>
  new Date(date.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10); // "2026-12-30"

const NOT_CANCELLED = { status: { $ne: ORDER_STATUS.CANCELLED } };

const salesSummary = async (todayStart, monthStart) => {
  const [result] = await Order.aggregate([
    { $match: { ...NOT_CANCELLED, createdAt: { $gte: monthStart } } },
    {
      $facet: {
        today: [
          { $match: { createdAt: { $gte: todayStart } } },
          { $group: { _id: null, total: { $sum: "$total" }, orders: { $sum: 1 } } },
        ],
        month: [{ $group: { _id: null, total: { $sum: "$total" }, orders: { $sum: 1 } } }],
        collected: [
          { $match: { paymentStatus: PAYMENT_STATUS.PAID } },
          { $group: { _id: null, total: { $sum: "$total" } } },
        ],
        // Tubo = benta − puhunan. Kasama lang ang mga item na may naitalang cost.
        profit: [
          { $unwind: "$items" },
          { $match: { "items.cost": { $type: "number" } } },
          {
            $group: {
              _id: null,
              revenue: { $sum: "$items.subtotal" },
              cost: { $sum: { $multiply: ["$items.cost", "$items.quantity"] } },
            },
          },
        ],
      },
    },
  ]);
  const profit = result.profit[0];

  return {
    today: { total: result.today[0]?.total ?? 0, orders: result.today[0]?.orders ?? 0 },
    month: { total: result.month[0]?.total ?? 0, orders: result.month[0]?.orders ?? 0 },
    collectedThisMonth: result.collected[0]?.total ?? 0,
    profitThisMonth: profit ? profit.revenue - profit.cost : 0,
    // Benta na may alam na puhunan: para malaman kung gaano kakumpleto ang kuwenta ng tubo
    revenueWithCost: profit?.revenue ?? 0,
  };
};

const orderCounts = async () => {
  const rows = await Order.aggregate([
    {
      $match: {
        status: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.SHIPPED] },
      },
    },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(rows.map((r) => [r._id, r.count]));

  const gcashToVerify = await Order.countDocuments({
    ...NOT_CANCELLED,
    paymentMethod: PAYMENT_METHOD.GCASH,
    paymentStatus: PAYMENT_STATUS.UNPAID,
  });

  return {
    pending: counts.pending ?? 0,
    confirmed: counts.confirmed ?? 0,
    shipped: counts.shipped ?? 0,
    gcashToVerify,
  };
};

const EXPIRING_DAYS = 30;

const stockAlerts = async (now) => {
  const soon = new Date(now.getTime() + EXPIRING_DAYS * DAY_MS);
  const hasStock = { $gt: ["$variants.stock", 0] };
  const hasExpiry = { $ne: [{ $type: "$variants.expiresAt" }, "missing"] };
  const [result] = await Product.aggregate([
    { $unwind: "$variants" },
    {
      $group: {
        _id: null,
        out: { $sum: { $cond: [{ $eq: ["$variants.stock", 0] }, 1, 0] } },
        low: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gt: ["$variants.stock", 0] },
                  { $lt: ["$variants.stock", "$lowStockAt"] },
                ],
              },
              1,
              0,
            ],
          },
        },
        // May stock pa pero lampas na sa expiration date
        expired: {
          $sum: {
            $cond: [{ $and: [hasStock, hasExpiry, { $lt: ["$variants.expiresAt", now] }] }, 1, 0],
          },
        },
        // Mag-e-expire sa loob ng 30 araw
        expiringSoon: {
          $sum: {
            $cond: [
              {
                $and: [
                  hasStock,
                  hasExpiry,
                  { $gte: ["$variants.expiresAt", now] },
                  { $lte: ["$variants.expiresAt", soon] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);
  return {
    low: result?.low ?? 0,
    out: result?.out ?? 0,
    expired: result?.expired ?? 0,
    expiringSoon: result?.expiringSoon ?? 0,
  };
};

const bestSellers = (monthStart) =>
  Order.aggregate([
    { $match: { ...NOT_CANCELLED, createdAt: { $gte: monthStart } } },
    { $unwind: "$items" },
    {
      $group: {
        _id: { productId: "$items.productId", variantId: "$items.variantId" },
        name: { $first: "$items.name" },
        flavor: { $first: "$items.flavor" },
        size: { $first: "$items.size" },
        quantity: { $sum: "$items.quantity" },
        revenue: { $sum: "$items.subtotal" },
      },
    },
    { $sort: { quantity: -1, revenue: -1 } },
    { $limit: 5 },
    {
      $project: {
        _id: 0,
        productId: "$_id.productId",
        variantId: "$_id.variantId",
        name: 1,
        flavor: 1,
        size: 1,
        quantity: 1,
        revenue: 1,
      },
    },
  ]);

// Benta sa huling 7 araw, kasama ang mga araw na walang benta (0)
const last7Days = async (todayStart) => {
  const from = new Date(todayStart.getTime() - 6 * DAY_MS);

  const rows = await Order.aggregate([
    { $match: { ...NOT_CANCELLED, createdAt: { $gte: from } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } },
        total: { $sum: "$total" },
        orders: { $sum: 1 },
      },
    },
  ]);
  const byDay = new Map(rows.map((r) => [r._id, r]));

  return Array.from({ length: 7 }, (_, i) => {
    const date = manilaDateKey(new Date(from.getTime() + i * DAY_MS));
    return { date, total: byDay.get(date)?.total ?? 0, orders: byDay.get(date)?.orders ?? 0 };
  });
};

const recentOrders = () =>
  Order.find()
    .select("orderNumber customer.name total status paymentStatus paymentMethod createdAt")
    .sort({ createdAt: -1, _id: -1 })
    .limit(5)
    .lean();

export const getDashboard = async (now = new Date()) => {
  const todayStart = startOfManilaDay(now);
  const monthStart = startOfManilaMonth(now);

  const [sales, orders, stock, topProducts, salesByDay, recent] = await Promise.all([
    salesSummary(todayStart, monthStart),
    orderCounts(),
    stockAlerts(now),
    bestSellers(monthStart),
    last7Days(todayStart),
    recentOrders(),
  ]);

  return { sales, orders, stock, bestSellers: topProducts, salesByDay, recentOrders: recent };
};
