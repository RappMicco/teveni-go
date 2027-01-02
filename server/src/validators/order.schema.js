import { z } from "zod";
import {
  FULFILLMENT,
  FULFILLMENT_LIST,
  PAYMENT_METHOD,
  PAYMENT_METHOD_LIST,
  MAX_ITEMS_PER_ORDER,
  MAX_QTY_PET_ITEM,
  ORDER_STATUS,
  ORDER_STATUS_LIST,
  PAYMENT_STATUS_LIST,
} from "../constants/orders.js";
import { objectId } from "./common.js";

export const phPhone = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^(09|\+639)\d{9}$/, "Use a PH mobile number, e.g. 09171234567."))
  .transform((p) => (p.startsWith("+63") ? `0${p.slice(3)}` : p));

const addressSchema = z.object({
  street: z.string().trim().min(3).max(150),
  barangay: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  landmark: z.string().trim().max(150).optional(),
});

const orderItemSchema = z.object({
  productId: objectId,
  variantId: objectId,
  quantity: z.number().int().min(1).max(MAX_QTY_PET_ITEM),
});

export const placeOrderSchema = z
  .object({
    customer: z.object({
      name: z.string().trim().min(2).max(80),
      phone: phPhone,
      email: z.string().trim().toLowerCase().pipe(z.email()).optional(),
    }),
    items: z.array(orderItemSchema).min(1).max(MAX_ITEMS_PER_ORDER),
    fulfillment: z.enum(FULFILLMENT_LIST),
    address: addressSchema.optional(),
    paymentMethod: z.enum(PAYMENT_METHOD_LIST),
    gcashReference: z
      .string()
      .trim()
      .regex(/^\d{13}$/, "GCash reference numbers have 13 digits.")
      .optional(),
    notes: z.string().trim().max(300).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.fulfillment === FULFILLMENT.DELIVERY && !data.address) {
      ctx.addIssue({
        code: "custom",
        path: ["address"],
        message: "Address is required for delivery.",
      });
    }

    if (data.paymentMethod === PAYMENT_METHOD.GCASH && !data.gcashReference) {
      ctx.addIssue({
        code: "custom",
        path: ["gcashReference"],
        message: "Enter the Gcash reference number.",
      });
    }

    const seen = new Set();
    data.items.forEach((item, i) => {
      const key = `${item.productId}:${item.variantId}`;
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", i],
          message: "This item is already in the order.",
        });
      }
      seen.add(key);
    });
  });

export const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(ORDER_STATUS_LIST).optional(),
  paymentStatus: z.enum(PAYMENT_STATUS_LIST).optional(),
  q: z.string().trim().min(1).max(50).optional(),
});

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUS_LIST),
    note: z.string().trim().min(1).max(200).optional(),
  })
  .refine((d) => d.status !== ORDER_STATUS.CANCELLED || d.note, {
    path: ["note"],
    message: "Give a reason for cancelling",
  });

export const updatePaymentSchema = z.object({
  paymentStatus: z.enum(PAYMENT_STATUS_LIST),
});

// Order tracking ng customer: kailangan ang order number AT ang phone number
export const trackOrderSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^TG-\d{6}-[A-Z2-9]{4}$/, "Use the order number on your receipt, e.g. TG-261230-7K3Q."),
  phone: phPhone,
});
