import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(5000),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  CLIENT_URL: z.url(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_HOURS: z.coerce.number().int().positive().default(8),

  // Ilang proxy ang dinadaanan bago umabot sa server (sa Render, tingnan ang README).
  // Mali ang bilang = mali ang IP na nakikita ng rate limit.
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
  CLOUDINARY_CLOUD_NAME: z.string().min(1, "CLOUDINARY_CLOUD_NAME is required!"),
  CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is required!"),
  CLOUDINARY_API_SECRET: z.string().min(1, "CLOUDINARY_API_SECRET is required!"),

  // Email kapag may bagong order. OPSYONAL: kapag walang laman, hindi magpapadala.
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  NOTIFY_EMAIL: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
