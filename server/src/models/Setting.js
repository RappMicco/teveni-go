import mongoose from "mongoose";
import { DELIVERY_FEE, FREE_DELIVERY_MIN, DEFAULT_HERO, SETTINGS_KEY } from "../constants/shop.js";

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false },
);

// Iisang dokumento lang ang collection na ito (key: "shop").
// Tinatawag itong "singleton" na dokumento.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: SETTINGS_KEY },

    deliveryFee: { type: Number, min: 0, default: DELIVERY_FEE },
    freeDeliveryMin: { type: Number, min: 0, default: FREE_DELIVERY_MIN }, // null = walang libre

    gcash: {
      name: { type: String, trim: true, default: "" },
      number: { type: String, trim: true, default: "" },
      qr: { type: imageSchema, default: null },
    },

    store: {
      phone: { type: String, trim: true, default: "" },
      email: { type: String, trim: true, default: "" },
      address: { type: String, trim: true, default: "" },
      hours: { type: String, trim: true, default: "" },
      facebook: { type: String, trim: true, default: "" },
      instagram: { type: String, trim: true, default: "" },
    },

    hero: {
      title: { type: String, trim: true, default: DEFAULT_HERO.title },
      subtitle: { type: String, trim: true, default: DEFAULT_HERO.subtitle },
      image: { type: imageSchema, default: null },
    },

    announcement: { type: String, trim: true, maxLength: 200, default: "" },
  },
  { timestamps: true },
);

export const Setting = mongoose.model("Setting", settingSchema);
