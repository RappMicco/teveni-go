import mongoose from "mongoose";

const variantSchema = new mongoose.Schema({
  flavor: {
    type: String,
    required: true,
    trim: true,
  },
  size: {
    type: String,
    required: true,
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0,
  },
  // Puhunan bawat piraso (magkano ninyo nabili). HINDI ipinapakita sa customer.
  cost: {
    type: Number,
    min: 0,
  },
  // Expiration date ng kasalukuyang stock ng option na ito
  expiresAt: {
    type: Date,
  },
});

const photoSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
  },
  publicId: {
    type: String,
    required: true,
  },
});

const productSchema = new mongoose.Schema(
  {
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxLength: 100,
    },
    // Brand ng tsokolate (hal. Toblerone, Cadbury). Ipinapakita sa umaandar na strip sa home page.
    brand: {
      type: String,
      trim: true,
      maxLength: 60,
      default: "",
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      maxLength: 2000,
    },
    photos: {
      type: [photoSchema],
      default: [],
    },
    variants: {
      type: [variantSchema],
      validate: [(v) => v.length > 0, "A product needs at least one variant"],
    },
    isShown: {
      type: Boolean,
      default: true,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
    },
    lowStockAt: {
      type: Number,
      default: 10,
      min: 0,
    },
    bestBeforeDays: {
      type: Number,
      min: 1,
    },
  },
  { timestamps: true },
);

productSchema.index({ brand: 1 });

export const Product = mongoose.model("Product", productSchema);
