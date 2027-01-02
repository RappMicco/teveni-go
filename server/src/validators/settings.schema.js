import { z } from "zod";

const text = (max) => z.string().trim().max(max);
// Tinatanggap ang "" para mabura ang isang link
const optionalUrl = z.union([
  z.literal(""),
  z.url("Use a full link, e.g. https://facebook.com/..."),
]);

export const updateSettingsSchema = z
  .object({
    deliveryFee: z.number().min(0).max(10_000),
    freeDeliveryMin: z.number().min(0).max(1_000_000).nullable(),
    gcash: z
      .object({
        name: text(80),
        number: z.union([
          z.literal(""),
          z
            .string()
            .trim()
            .regex(/^09\d{9}$/, "Use a GCash number like 09171234567."),
        ]),
      })
      .partial(),
    store: z
      .object({
        phone: text(30),
        email: z.union([z.literal(""), z.string().trim().toLowerCase().pipe(z.email())]),
        address: text(200),
        hours: text(100),
        facebook: optionalUrl,
        instagram: optionalUrl,
      })
      .partial(),
    hero: z.object({ title: text(80).min(2), subtitle: text(200) }).partial(),
    announcement: text(200),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, "Nothing to update");
