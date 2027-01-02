import { Product } from "../../models/Product.js";
import { Category } from "../../models/Category.js";
import { AppError } from "../../utils/AppError.js";
import { slugify } from "../../utils/slugify.js";
import { escapeRegex } from "../../utils/escapeRegex.js";
import { uploadImage, deleteImage } from "../upload.service.js";
import { MAX_PHOTOS } from "../../constants/uploads.js";

const assertCategoryExists = async (categoryId) => {
  const exists = await Category.exists({ _id: categoryId });

  if (!exists) {
    throw new AppError("Invalid input", 400, { categoryId: ["Category not found"] });
  }
};

const mergeVariants = (existing, incoming) => {
  const existingById = new Map(existing.map((v) => [v._id.toString(), v]));
  const keptIds = new Set();

  const merged = incoming.map((v) => {
    const fields = {
      flavor: v.flavor,
      size: v.size,
      price: v.price,
      cost: v.cost,
      expiresAt: v.expiresAt ?? undefined, // null → burahin
    };
    if (!v._id) return { ...fields, stock: 0 };

    const current = existingById.get(v._id);
    if (!current) throw new AppError(`Variant not found: ${v._id}`, 400);

    keptIds.add(v._id);
    return { _id: current._id, ...fields, stock: current.stock };
  });

  const removedWithStock = existing.filter((v) => !keptIds.has(v._id.toString()) && v.stock > 0);

  if (removedWithStock.length > 0) {
    throw new AppError(
      "Cannot remove a variant that still has stock. Sell or adjust it first.",
      409,
    );
  }

  return merged;
};

const STATUS_FILTERS = {
  all: {},
  shown: { isShown: true },
  hidden: { isShown: false },
  "low-stock": { $expr: { $lt: [{ $min: "$variants.stock" }, "$lowStockAt"] } },
};

const DAY_MS = 24 * 60 * 60 * 1000;
export const EXPIRING_DAYS = 30;

// Function, dahil nagbabago ang "ngayon" bawat request
const statusFilter = (status) =>
  status === "expiring"
    ? {
        variants: {
          $elemMatch: {
            stock: { $gt: 0 },
            expiresAt: { $lte: new Date(Date.now() + EXPIRING_DAYS * DAY_MS) },
          },
        },
      }
    : STATUS_FILTERS[status];

const cleanupImages = (photos) =>
  Promise.allSettled(photos.map((photo) => deleteImage(photo.publicId)));

export const listProducts = async ({ page, limit, q, status }) => {
  const filter = { ...statusFilter(status) };
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ name: pattern }, { brand: pattern }];
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const getProduct = async (id) => {
  const product = await Product.findById(id).populate("categoryId", "name slug").lean();
  if (!product) throw new AppError("Product not found", 404);
  return product;
};

export const createProduct = async (data) => {
  await assertCategoryExists(data.categoryId);

  return Product.create({
    ...data,
    slug: slugify(data.name),
    variants: data.variants.map((v) => ({ ...v, stock: 0 })),
  });
};

export const updateProduct = async (id, data) => {
  const product = await Product.findById(id);
  if (!product) throw new AppError("Product not found", 404);

  const { name, variants, ...rest } = data;

  if (rest.categoryId) await assertCategoryExists(rest.categoryId);
  if (name) {
    product.name = name;
    product.slug = slugify(name);
  }
  if (variants) product.variants = mergeVariants(product.variants, variants);

  product.set(rest);
  await product.save();
  return product;
};

export const deleteProduct = async (id) => {
  const deleted = await Product.findByIdAndDelete(id);
  if (!deleted) throw new AppError("Product not found", 404);
  await cleanupImages(deleted.photos);
};

// ==================================== ADD PHOTOS, REMOVE PHOTOS ==========================================
export const addPhotos = async (id, files) => {
  if (!files?.length) throw new AppError("Choose at least one photo", 400);

  const product = await Product.findById(id);
  if (!product) throw new AppError("Product not found", 404);

  if (product.photos.length + files.length > MAX_PHOTOS) {
    throw new AppError(`A product can have at most ${MAX_PHOTOS} photos`, 400);
  }

  const results = await Promise.allSettled(files.map((file) => uploadImage(file.buffer)));
  const uploaded = results.filter((r) => r.status === "fulfilled").map((r) => r.value);

  if (uploaded.length !== files.length) {
    await cleanupImages(uploaded);
    throw new AppError("Photo upload failed. Please try again.", 502);
  }

  try {
    product.photos.push(...uploaded);
    await product.save();
  } catch (err) {
    await cleanupImages(uploaded);
    throw err;
  }

  return product;
};

export const removePhoto = async (id, photoId) => {
  const product = await Product.findById(id);
  if (!product) throw new AppError("Product not found.", 404);

  const photo = product.photos.id(photoId);
  if (!photo) throw new AppError("Photo not found.", 404);

  const { publicId } = photo;
  photo.deleteOne();
  await product.save();

  await deleteImage(publicId).catch((err) => console.error("Cloudinary delete failed:", err));
  return product;
};
