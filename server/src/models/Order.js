import mongoose from "mongoose";
import {
  ORDER_STATUS,
  ORDER_STATUS_LIST,
  FULFILLMENT_LIST,
  PAYMENT_METHOD_LIST,
  PAYMENT_STATUS,
  PAYMENT_STATUS_LIST,
} from "../constants/orders.js";

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    brand: { type: String },
    flavor: { type: String },
    size: { type: String },
    price: { type: Number, required: true, min: 0 },
    cost: { type: Number, min: 0 }, // puhunan sa oras ng order, para sa kuwenta ng tubo
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const addressSchema = new mongoose.Schema(
  {
    street: { type: String, required: true, trim: true },
    barangay: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true },
  },
  { _id: false },
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUS_LIST, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    note: { type: String, trim: true, maxLength: 200 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String },
    },
    items: {
      type: [orderItemSchema],
      validate: [(v) => v.length > 0, "An order needs at least one item."],
    },

    fulfillment: { type: String, enum: FULFILLMENT_LIST, required: true },
    address: { type: addressSchema },

    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },

    paymentMethod: { type: String, enum: PAYMENT_METHOD_LIST, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUS_LIST, default: PAYMENT_STATUS.UNPAID },
    gcashReference: { type: String, trim: true },

    paymentUpdatedAt: { type: Date },
    paymentUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    status: { type: String, enum: ORDER_STATUS_LIST, default: ORDER_STATUS.PENDING },
    statusHistory: [statusHistorySchema],

    notes: { type: String, trim: true, maxLength: 300 },
  },
  {
    timestamps: true,
  },
);

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ customerId: 1, createdAt: -1 });

export const Order = mongoose.model("Order", orderSchema);
