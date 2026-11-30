import { Product } from "../models/product.js";
import { AppError } from "../utils/AppError.js";

const PUBLIC_FIELDS = "name slug description photos variants isBestSeller categoryId";

export const listProducts = async (req, res) => {
  const filter = { isShown: true };
  if (req.query.bestSeller === "true") filter.isBestSeller = true;

  const products = await Product.find(filter).select(PUBLIC_FIELDS).sort({ createdAt: -1 }).lean();

  res.json({ data: products });
};

export const getProductBySlug = async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isShown: true })
    .select(PUBLIC_FIELDS)
    .lean();

  if (!product) throw new AppError("Product not found", 404);

  res.json({ data: product });
};
