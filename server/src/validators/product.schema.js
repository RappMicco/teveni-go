import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

const newVariant = z.object({
  flavor: z.string().trim().min(1, "Flavor is required").max(50),
  size: z.string().trim().min(1, "Size is required").max(30),
  price: z.number().nonnegative("Price cannot be negative").max(100_000),
});

const variantInput = newVariant.extend({ _id: objectId.optional() });

const productFields = {
  name: z.string().trim().min(2, "Name is too short").max(100),
  categoryId: objectId,
  description: z.string().trim().max(2000).optional(),
  isShown: z.boolean().optional(),
  lowSotckAt: z.number().int().min(0).max(10_000).optional(),
  bestBeforeDays: z.number().int().min(1).max(3650).optional(),
};

export const createProductSchema = z.object({
  ...productFields,
  variants: z.array(newVariant).min(1, "Add at least one variant").max(20),
});

export const updateProdudctSchema = z
  .object({
    ...productFields,
    variants: z.array(variantInput).min(1, "Add at least one variant").max(20),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Nothing to update");

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
  status: z.enum(["all", "shown", "hidden", "low-stock"]).default("all"),
});
