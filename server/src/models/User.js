import mongoose from "mongoose";
import { ROLE_LIST, ROLES } from "../constants/roles.js";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxLength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ROLE_LIST,
      default: ROLES.ADMIN,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
    },
    // Lahat ng token na ginawa BAGO ito ay hindi na tatanggapin
    passwordChangedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);
export const User = mongoose.model("User", userSchema);
