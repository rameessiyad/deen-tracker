import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  APP_NAME: z.string().default("Deen Tracker"),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGINS: z.string().default(""),
  JWT_ACCESS_SECRET: z.string().min(16),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().default(30),
  GOOGLE_CLIENT_IDS: z.string().default(""),
  // Password-reset email delivery: none | console (dev only) | smtp
  MAIL_PROVIDER: z.enum(["none", "console", "smtp"]).default("none"),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  MAIL_FROM: z.string().default(""),
  RESET_LINK_BASE: z.string().default("deentracker://reset-password"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Print only variable names, never values.
  const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
  throw new Error(`Invalid environment configuration: ${names}`);
}

const e = parsed.data;
if (e.NODE_ENV === "production" && e.MAIL_PROVIDER === "console") {
  throw new Error("MAIL_PROVIDER=console is not allowed in production");
}

export const env = {
  ...e,
  isProd: e.NODE_ENV === "production",
  corsOrigins: e.CORS_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean),
  googleClientIds: e.GOOGLE_CLIENT_IDS.split(",").map((s) => s.trim()).filter(Boolean),
};
