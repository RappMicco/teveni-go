import mongoose from "mongoose";

export const STOCK_REASONS = Object.freeze({
  ORDER: "order",
  cancel: "cancel",
  RESTOCK: "restock",
  ADJUSTMENT: "adjustment",
});

const stockMovementSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, required: true },
    change: { type: Number, required: true },
    reason: { type: String, enum: Object.values(STOCK_REASONS), required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    note: { type: String, trim: true, maxLength: 200 },
  },
  { timestamps: true },
);

stockMovementSchema.index({ product: 1, variantId: 1, createdAt: -1 });

export const StockMovement = mongoose.model("StockMovement", stockMovementSchema);
