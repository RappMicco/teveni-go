import mongoose from "mongoose";
import { Product } from "../../models/Product.js";
import { StockMovement } from "../../models/StockMovement.js";
import { AppError } from "../../utils/AppError.js";
import { escapeRegex } from "../../utils/escapeRegex.js";
import { STOCK_REASONS } from "../../constants/stock.js";

const EXPIRING_DAYS = 30;

// Function, dahil nagbabago ang petsa ngayon bawat request
const stockFilter = (status) =>
  ({
    all: {},
    out: { stock: 0 },
    low: { $expr: { $and: [{ $gt: ["$stock", 0] }, { $lt: ["$stock", "$lowStockAt"] }] } },
    // May stock pa at mag-e-expire sa loob ng 30 araw (o expired na)
    expiring: {
      stock: { $gt: 0 },
      expiresAt: { $lte: new Date(Date.now() + EXPIRING_DAYS * 24 * 60 * 60 * 1000) },
    },
  })[status];

export const listInventory = async ({ page, limit, status, q }) => {
  const [result] = await Product.aggregate([
    {
      $match: q
        ? {
            $or: ["name", "brand"].map((f) => ({ [f]: { $regex: escapeRegex(q), $options: "i" } })),
          }
        : {},
    },
    { $unwind: "$variants" },
    {
      $project: {
        _id: 0,
        productId: "$_id",
        variantId: "$variants._id",
        name: 1,
        brand: 1,
        flavor: "$variants.flavor",
        size: "$variants.size",
        stock: "$variants.stock",
        expiresAt: "$variants.expiresAt",
        lowStockAt: 1,
        isShown: 1,
      },
    },
    { $match: stockFilter(status) },
    // Pinakamalapit mag-expire muna sa tab na "expiring"; pinakakaunting stock muna sa iba
    { $sort: status === "expiring" ? { expiresAt: 1, name: 1 } : { stock: 1, name: 1 } },
    {
      $facet: {
        data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        total: [{ $count: "count" }],
      },
    },
  ]);

  const total = result.total[0]?.count ?? 0;
  return { data: result.data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

// ======================= RESTOCK AT ADJUSTMENT ================================
const explainMovementFailure = async ({ productId, variantId }, change, session) => {
  const product = await Product.findById(productId).session(session).lean();
  if (!product) return new AppError("Product not found.", 404);

  const variant = product.variants.find((v) => v._id.equals(variantId));
  if (!variantId) return new AppError("Variant not found.", 404);

  return new AppError(
    `
    Cannot remove ${-change} from "${product.name}. Only ${variant.stock} in stock.`,
    409,
    { available: variant.stock },
  );
};

export const recordMovement = async (input, { userId }) => {
  const change = input.reason === STOCK_REASONS.RESTOCK ? input.quantity : input.change;
  let result;

  await mongoose.connection.transaction(async (session) => {
    const product = await Product.findOneAndUpdate(
      {
        _id: input.productId,
        variants: {
          $elemMatch: { _id: input.variantId, ...(change < 0 && { stock: { $gte: -change } }) },
        },
      },
      { $inc: { "variants.$.stock": change } },
      { session, returnDocument: "after" },
    );

    if (!product) throw await explainMovementFailure(input, change, session);

    const [movement] = await StockMovement.create(
      [
        {
          productId: product._id,
          variantId: input.variantId,
          change,
          reason: input.reason,
          userId,
          note: input.note,
        },
      ],
      { session },
    );

    result = { movement, stock: product.variants.id(input.variantId).stock };
  });

  return result;
};

// ======================================= HISTORY ===========================================
export const getMovementHistory = async (productId, variantId, { page, limit }) => {
  const product = await Product.findById(productId).select("name variants").lean();
  const variant = product?.variants.find((v) => v._id.equals(variantId));
  if (!variant) throw new AppError("Product or variant not found.", 404);

  const filter = { productId, variantId };
  const [data, total] = await Promise.all([
    StockMovement.find(filter)
      .populate("userId", "name")
      .populate("orderId", "orderNumber")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    StockMovement.countDocuments(filter),
  ]);

  return {
    variant: {
      name: product.name,
      flavor: variant.flavor,
      size: variant.size,
      stock: variant.stock,
    },
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};
