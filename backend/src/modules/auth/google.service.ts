import { OAuth2Client } from "google-auth-library";
import { env } from "../../config/env.js";
import { AppError, unauthorized } from "../../utils/errors.js";

export interface GoogleIdentity {
  sub: string;
  email: string | null;
  emailVerified: boolean;
  name: string;
}
export type GoogleVerifier = (idToken: string) => Promise<GoogleIdentity>;

let override: GoogleVerifier | null = null;
/** Test hook: replace Google verification. */
export const setGoogleVerifier = (fn: GoogleVerifier | null) => {
  override = fn;
};

const client = new OAuth2Client();

/** Verifies signature, issuer, expiry and audience using Google's official library. */
export const verifyGoogleIdToken: GoogleVerifier = async (idToken) => {
  if (override) return override(idToken);
  if (env.googleClientIds.length === 0) {
    throw new AppError(503, "GOOGLE_NOT_CONFIGURED", "Google sign-in is not configured on the server");
  }
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: env.googleClientIds });
    const p = ticket.getPayload();
    if (!p?.sub) throw new Error("no payload");
    return {
      sub: p.sub,
      email: p.email ?? null,
      emailVerified: p.email_verified === true,
      name: p.name ?? p.email ?? "Google User",
    };
  } catch {
    throw unauthorized("INVALID_GOOGLE_TOKEN", "Google sign-in could not be verified");
  }
};
