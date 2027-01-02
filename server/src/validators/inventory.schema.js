import z from "zod";
import { objectId, pagination } from "./common.js";
import { STOCK_REASONS } from "../constants/stock.js";

const target = {
  productId: objectId,
  variantId: objectId,
};

export const stockMovementSchema = z.discriminatedUnion("reason", [
  z.object({
    reason: z.literal(STOCK_REASONS.RESTOCK),
    ...target,
    quantity: z.number().int().min(1).max(10000),
    note: z.string().trim().max(200).optional(),
  }),
  z.object({
    reason: z.literal(STOCK_REASONS.ADJUSTMENT),
    ...target,
    change: z
      .number()
      .int()
      .min(-10000)
      .max(10000)
      .refine((n) => n !== 0, "Change cannot be zero."),
    note: z.string().trim().min(3, "Explain why the stock is being adjusted.").max(200),
  }),
]);

export const listInventoryQuerySchema = z.object({
  ...pagination,
  status: z.enum(["all", "low", "out", "expiring"]).default("all"),
  q: z.string().trim().min(1).max(50).optional(),
});

export const movementHistoryQuerySchema = z.object({ ...pagination });
