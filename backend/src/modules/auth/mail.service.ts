import nodemailer from "nodemailer";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";

export type MailSender = (to: string, subject: string, text: string) => Promise<void>;

let override: MailSender | null = null;
/** Test hook: replace the mail transport. */
export const setMailSender = (fn: MailSender | null) => {
  override = fn;
};

export const isMailConfigured = () =>
  override !== null ||
  env.MAIL_PROVIDER === "console" ||
  (env.MAIL_PROVIDER === "smtp" && !!env.SMTP_HOST && !!env.MAIL_FROM);

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  if (override) return override(to, subject, text);
  if (!isMailConfigured()) throw new AppError(503, "MAIL_NOT_CONFIGURED", "Email delivery is not configured on the server");
  if (env.MAIL_PROVIDER === "console") {
    // Development only (blocked in production by env validation).
    console.log(`[DEV MAIL] to ${to}\n${subject}\n${text}`);
    return;
  }
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  try {
    await transport.sendMail({ from: env.MAIL_FROM, to, subject, text });
  } catch {
    throw new AppError(502, "MAIL_SEND_FAILED", "Could not send email");
  }
}
