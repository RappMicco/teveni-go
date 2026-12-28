import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxLength: 80 },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    orderCount: { type: Number, default: 0, min: 0 },
    lastOrderAt: { type: Date },
  },
  {
    timestamps: true,
  },
);

export const Customer = mongoose.model("Customer", customerSchema);
