import argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";

export const hashPassword = (password: string) => argon2.hash(password, { type: argon2.argon2id });
export const verifyPassword = (hash: string, password: string) => argon2.verify(hash, password).catch(() => false);

/** Refresh/reset tokens are high-entropy random strings, so a plain SHA-256 is sufficient for storage. */
export const newOpaqueToken = () => randomBytes(48).toString("base64url");
export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
