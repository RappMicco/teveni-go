import { z } from "zod";
import { ROLE_LIST } from "../constants/roles.js";

const password = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(200, "That password is too long.");

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(100),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email.")),
  role: z.enum(ROLE_LIST),
  password,
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    role: z.enum(ROLE_LIST),
    isActive: z.boolean(),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, "Nothing to update");

export const resetPasswordSchema = z.object({ password });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(200),
    newPassword: password,
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    path: ["newPassword"],
    message: "Choose a different password.",
  });
