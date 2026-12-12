import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { unauthorized } from "./errors.js";

export const signAccessToken = (userId: string) =>
  jwt.sign({ sub: userId, typ: "access" }, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"],
  });

export function verifyAccessToken(token: string): string {
  try {
    const p = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
    if (typeof p === "object" && p.typ === "access" && typeof p.sub === "string") return p.sub;
  } catch {
    /* fallthrough */
  }
  throw unauthorized("INVALID_TOKEN", "Invalid or expired access token");
}
