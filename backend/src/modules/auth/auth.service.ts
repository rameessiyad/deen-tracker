import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { hashPassword, newOpaqueToken, sha256, verifyPassword } from "../../utils/crypto.js";
import { AppError, badRequest, conflict, unauthorized } from "../../utils/errors.js";
import { signAccessToken } from "../../utils/jwt.js";
import { normalizePhone, tryNormalizeIdentifier, type NormalizedPhone } from "../../utils/phone.js";
import { publicSettings, publicUser } from "../users/users.service.js";
import { verifyGoogleIdToken } from "./google.service.js";
import { isMailConfigured, sendMail } from "./mail.service.js";
import type { LoginInput, RegisterInput } from "./auth.validation.js";

const RESET_TTL_MS = 30 * 60_000;
const RESET_COOLDOWN_MS = 60_000;
// Used to equalize timing when the account does not exist.
const DUMMY_HASH = "$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHRzb21lc2FsdA$0000000000000000000000000000000000000000000";

/* ---------- tokens ---------- */

async function issueTokens(userId: string) {
  const refreshToken = newOpaqueToken();
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000),
    },
  });
  return { accessToken: signAccessToken(userId), refreshToken };
}

async function session(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { settings: true, prayerSettings: true } });
  return {
    user: publicUser(user),
    settings: user.settings ? publicSettings(user.settings) : null,
    tokens: await issueTokens(userId),
  };
}

export async function refresh(refreshToken: string) {
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) } });
  if (!row) throw unauthorized("INVALID_REFRESH_TOKEN", "Session expired");
  if (row.revokedAt) {
    // Reuse of a rotated token => assume theft, kill every session of this user.
    await prisma.refreshToken.updateMany({ where: { userId: row.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    throw unauthorized("INVALID_REFRESH_TOKEN", "Session expired");
  }
  if (row.expiresAt < new Date()) throw unauthorized("INVALID_REFRESH_TOKEN", "Session expired");

  // Atomic rotation: only one concurrent request can revoke the row.
  const { count } = await prisma.refreshToken.updateMany({ where: { id: row.id, revokedAt: null }, data: { revokedAt: new Date() } });
  if (count === 0) throw unauthorized("INVALID_REFRESH_TOKEN", "Session expired");
  return issueTokens(row.userId);
}

export async function logout(refreshToken: string) {
  await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
}

/* ---------- register / login ---------- */

export async function register(input: RegisterInput) {
  const phone: NormalizedPhone | null = input.mobileNumber && input.countryCode ? normalizePhone(input.countryCode, input.mobileNumber) : null;

  const [emailOwner, phoneOwner] = await Promise.all([
    input.email ? prisma.user.findUnique({ where: { email: input.email }, select: { id: true } }) : null,
    phone ? prisma.user.findUnique({ where: { normalizedPhone: phone.e164 }, select: { id: true } }) : null,
  ]);
  if (emailOwner) throw conflict("EMAIL_TAKEN", "This email address is already registered");
  if (phoneOwner) throw conflict("PHONE_TAKEN", "This mobile number is already registered");

  try {
    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email ?? null,
        countryCode: phone?.countryCode ?? null,
        mobileNumber: phone?.nationalNumber ?? null,
        normalizedPhone: phone?.e164 ?? null,
        passwordHash: await hashPassword(input.password),
        authProvider: "PASSWORD",
        settings: { create: { language: input.language ?? "en" } },
      },
    });
    return session(user.id);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw conflict("ACCOUNT_EXISTS", "An account with these details already exists");
    throw e;
  }
}

export async function login({ identifier, password, defaultCountry }: LoginInput) {
  // One entry point: "@" means email, anything else is treated as a mobile number.
  const where = identifier.includes("@")
    ? { email: identifier.toLowerCase() }
    : (() => {
        const phone = tryNormalizeIdentifier(identifier, defaultCountry);
        return phone ? { normalizedPhone: phone.e164 } : null;
      })();
  const user = where ? await prisma.user.findUnique({ where }) : null;

  const valid = await verifyPassword(user?.passwordHash ?? DUMMY_HASH, password);
  if (!user || !user.passwordHash || !valid) throw unauthorized("INVALID_CREDENTIALS", "Incorrect email, mobile number or password");
  return session(user.id);
}

/* ---------- password reset (email only) ---------- */

export async function forgotPassword(email: string) {
  if (!isMailConfigured()) throw new AppError(503, "MAIL_NOT_CONFIGURED", "Email delivery is not configured on the server");
  const user = await prisma.user.findUnique({ where: { email } });

  if (user?.passwordHash) {
    const last = await prisma.passwordResetToken.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
    if (!last || Date.now() - last.createdAt.getTime() >= RESET_COOLDOWN_MS) {
      const token = newOpaqueToken();
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }); // only the latest link works
      await prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) },
      });
      const link = `${env.RESET_LINK_BASE}?token=${token}`;
      try {
        await sendMail(
          email,
          `${env.APP_NAME} password reset`,
          `Use this link to reset your password (valid for 30 minutes):\n${link}\n\nOr paste this code in the app: ${token}\n\nIf you did not request this, ignore this email.`,
        );
      } catch {
        console.error("Password reset email could not be sent"); // swallowed so responses don't reveal whether the account exists
      }
    }
  }
  return { sent: true }; // identical response whether or not the account exists
}

export async function resetPassword(token: string, newPassword: string) {
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) throw badRequest("INVALID_RESET_TOKEN", "This reset link is invalid or has expired");

  // Atomically claim the token so it can only be used once.
  const claimed = await prisma.passwordResetToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (claimed.count === 0) throw badRequest("INVALID_RESET_TOKEN", "This reset link is invalid or has expired");

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash, isEmailVerified: true } }), // proved control of the inbox
    prisma.passwordResetToken.deleteMany({ where: { userId: row.userId } }),
    prisma.refreshToken.updateMany({ where: { userId: row.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  return { reset: true };
}

/* ---------- Google ---------- */

export async function googleLogin(idToken: string, language?: string) {
  const g = await verifyGoogleIdToken(idToken);
  const byGoogle = await prisma.user.findUnique({ where: { googleId: g.sub } });
  if (byGoogle) return session(byGoogle.id);

  // Never merge into an existing account just because the email matches.
  const email = g.email && g.emailVerified ? g.email.toLowerCase() : null;
  if (email && (await prisma.user.findUnique({ where: { email } }))) {
    throw conflict("EMAIL_IN_USE", "An account with this email already exists. Sign in with your original method.");
  }
  const user = await prisma.user.create({
    data: {
      fullName: g.name,
      email,
      isEmailVerified: email !== null,
      authProvider: "GOOGLE",
      googleId: g.sub,
      settings: { create: { language: language ?? "en" } },
    },
  });
  return session(user.id);
}
