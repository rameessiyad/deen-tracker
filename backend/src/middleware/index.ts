import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import { rateLimit } from "express-rate-limit";
import { ZodError, type ZodType } from "zod";
import { env } from "../config/env.js";
import { AppError, unauthorized } from "../utils/errors.js";
import { verifyAccessToken } from "../utils/jwt.js";

export const requireAuth: RequestHandler = (req, _res, next) => {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) throw unauthorized();
  req.userId = verifyAccessToken(h.slice(7));
  next();
};

export const validate =
  <T>(schema: ZodType<T>): RequestHandler =>
  (req, _res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };

export const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: env.NODE_ENV === "test" ? 10_000 : 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "RATE_LIMITED", message: "Too many attempts, try again later" } },
});

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Route not found" } });
};

export const errorHandler: ErrorRequestHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    const fields = err.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid request", details: fields } });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.status).json({ success: false, error: { code: err.code, message: err.message, details: err.details } });
    return;
  }
  if ((err as { type?: string })?.type === "entity.parse.failed") {
    res.status(400).json({ success: false, error: { code: "BAD_JSON", message: "Malformed JSON body" } });
    return;
  }
  // Log only the error name/message - never request bodies.
  console.error("Unhandled error:", err instanceof Error ? `${err.name}: ${err.message}` : "unknown");
  res.status(500).json({ success: false, error: { code: "INTERNAL", message: "Something went wrong" } });
};
