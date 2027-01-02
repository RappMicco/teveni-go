import { Product } from "../models/Product.js";
import { Category } from "../models/Category.js";
import { AppError } from "../utils/AppError.js";
import { escapeRegex } from "../utils/escapeRegex.js";

// Walang lowStockAt, isShown, publicId ng photo, at lalo na ang COST (puhunan) ng variant.
// Kaya isa-isang pinipili ang mga field ng variant sa halip na "variants" lang.
const PUBLIC_FIELDS = [
  "name slug brand description photos.url photos._id isBestSeller categoryId bestBeforeDays",
  "variants._id variants.flavor variants.size variants.price variants.stock variants.expiresAt",
].join(" ");

export const listProducts = async (req, res) => {
  const { category, q, bestSeller, brand } = req.validated.query;
  const filter = { isShown: true };

  if (bestSeller) filter.isBestSeller = true;
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ name: pattern }, { brand: pattern }];
  }
  // Eksaktong brand, pero hindi mahalaga ang laki ng titik
  if (brand) filter.brand = { $regex: `^${escapeRegex(brand)}$`, $options: "i" };

  if (category) {
    const found = await Category.findOne({ slug: category }).select("_id").lean();
    if (!found) return res.json({ data: [] }); // walang ganoong category: walang produkto
    filter.categoryId = found._id;
  }

  const products = await Product.find(filter)
    .select(PUBLIC_FIELDS)
    .populate("categoryId", "name slug")
    .sort({ isBestSeller: -1, createdAt: -1 })
    .lean();

  res.json({ data: products });
};

export const getProductBySlug = async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isShown: true })
    .select(PUBLIC_FIELDS)
    .populate("categoryId", "name slug")
    .lean();

  if (!product) throw new AppError("Product not found", 404);

  res.json({ data: product });
};

// Mga brand ng mga produktong naka-show, para sa umaandar na strip at sa filter
export const listBrands = async (req, res) => {
  const brands = await Product.distinct("brand", { isShown: true, brand: { $nin: ["", null] } });
  res.json({ data: brands.sort((a, b) => a.localeCompare(b)) });
};
