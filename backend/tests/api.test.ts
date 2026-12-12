import request from "supertest";
import jwt from "jsonwebtoken";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { setGoogleVerifier } from "../src/modules/auth/google.service.js";
import { setMailSender } from "../src/modules/auth/mail.service.js";
import { hashPassword, sha256, verifyPassword } from "../src/utils/crypto.js";
import { signAccessToken } from "../src/utils/jwt.js";

// Integration tests: real Express app + real Prisma/Neon, with mail and Google stubbed.
const api = request(app);
const base = "/api/v1";
const PASSWORD = "Passw0rdOK";
const mails = new Map<string, string>(); // email -> latest mail body
const createdPhones: string[] = [];
const createdEmails: string[] = [];
const createdGoogleIds: string[] = [];

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const randEmail = () => {
  const e = `t_${uid()}@example.com`;
  createdEmails.push(e);
  return e;
};
const randPhone = () => {
  const mobileNumber = "9" + String(Math.floor(Math.random() * 1e9)).padStart(9, "0");
  createdPhones.push(`+91${mobileNumber}`);
  return { countryCode: "+91", mobileNumber };
};
const tokenFromMail = (email: string) => /token=([\w-]+)/.exec(mails.get(email) ?? "")![1]!;

async function registerWith(body: object) {
  const res = await api.post(`${base}/auth/register`).send({ fullName: "Test User", password: PASSWORD, ...body });
  return res;
}

beforeAll(() => {
  setMailSender(async (to, _subject, text) => {
    mails.set(to, text);
  });
});

afterAll(async () => {
  setMailSender(null);
  setGoogleVerifier(null);
  await prisma.user.deleteMany({
    where: { OR: [{ normalizedPhone: { in: createdPhones } }, { email: { in: createdEmails } }, { googleId: { in: createdGoogleIds } }] },
  });
  await prisma.$disconnect();
});

describe("password hashing & JWT", () => {
  it("hashes with argon2id and verifies", async () => {
    const h = await hashPassword(PASSWORD);
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(h, PASSWORD)).toBe(true);
    expect(await verifyPassword(h, "wrong")).toBe(false);
  });
  it("generates a verifiable access token and rejects forged ones", async () => {
    const id = "11111111-1111-1111-1111-111111111111";
    expect((jwt.decode(signAccessToken(id)) as { sub: string }).sub).toBe(id);
    const forged = jwt.sign({ sub: "x", typ: "access" }, "not-the-secret");
    await api.get(`${base}/users/me`).set("Authorization", `Bearer ${forged}`).expect(401);
    await api.get(`${base}/users/me`).expect(401);
  });
});

describe("registration validation", () => {
  it("requires at least one of email / mobile", async () => {
    const r = await registerWith({});
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("VALIDATION_ERROR");
  });
  it("rejects invalid input", async () => {
    const bad = [
      { email: "not-an-email" },
      { email: randEmail(), password: "short1" },
      { email: randEmail(), password: "nonumbersHere" },
      { email: randEmail(), fullName: "A" },
      { countryCode: "91", mobileNumber: "9876543210" },
      { mobileNumber: "9876543210" }, // missing country code
      { countryCode: "+91", mobileNumber: "12345" }, // not a valid number
    ];
    for (const body of bad) expect((await registerWith(body)).status).toBe(400);
  });
  it("accepts email only, mobile only, or both - and returns a session without OTP", async () => {
    const email = randEmail();
    const a = await registerWith({ email: email.toUpperCase() });
    expect(a.status).toBe(201);
    expect(a.body.data.user.email).toBe(email); // normalized to lower-case
    expect(a.body.data.user.mobileNumber).toBeNull();
    expect(a.body.data.tokens.refreshToken).toBeTruthy();

    const b = await registerWith({ ...randPhone() });
    expect(b.status).toBe(201);
    expect(b.body.data.user.email).toBeNull();

    const c = await registerWith({ email: randEmail(), ...randPhone(), language: "ar" });
    expect(c.status).toBe(201);
    expect(c.body.data.settings.language).toBe("ar"); // settings auto-created, language persisted
    expect(JSON.stringify(c.body)).not.toMatch(/passwordHash/);
  });
  it("rejects duplicate emails and duplicate (normalized) phone numbers", async () => {
    const email = randEmail();
    const phone = randPhone();
    await registerWith({ email, ...phone }).then((r) => expect(r.status).toBe(201));

    const e = await registerWith({ email: email.toUpperCase() });
    expect([e.status, e.body.error.code]).toEqual([409, "EMAIL_TAKEN"]);
    const p = await registerWith({ countryCode: "+91", mobileNumber: phone.mobileNumber.replace(/(\d{5})(\d+)/, "$1 $2") });
    expect([p.status, p.body.error.code]).toEqual([409, "PHONE_TAKEN"]);
  });
});

describe("login (single identifier)", () => {
  const email = randEmail();
  const phone = randPhone();
  beforeAll(async () => {
    expect((await registerWith({ email, ...phone })).status).toBe(201);
  });

  it("logs in with email (case-insensitive)", async () => {
    await api.post(`${base}/auth/login`).send({ identifier: email.toUpperCase(), password: PASSWORD }).expect(200);
  });
  it("logs in with an international number, with or without formatting", async () => {
    await api.post(`${base}/auth/login`).send({ identifier: `+91${phone.mobileNumber}`, password: PASSWORD }).expect(200);
    await api.post(`${base}/auth/login`).send({ identifier: `+91 ${phone.mobileNumber.slice(0, 5)}-${phone.mobileNumber.slice(5)}`, password: PASSWORD }).expect(200);
  });
  it("accepts a national number using the default country", async () => {
    await api.post(`${base}/auth/login`).send({ identifier: phone.mobileNumber, defaultCountry: "IN", password: PASSWORD }).expect(200);
  });
  it("rejects wrong password, unknown user and garbage with the same error", async () => {
    const a = await api.post(`${base}/auth/login`).send({ identifier: email, password: "WrongPass1" }).expect(401);
    const b = await api.post(`${base}/auth/login`).send({ identifier: randEmail(), password: PASSWORD }).expect(401);
    const c = await api.post(`${base}/auth/login`).send({ identifier: "not a phone", password: PASSWORD }).expect(401);
    expect(a.body.error.code).toBe("INVALID_CREDENTIALS");
    expect(b.body.error).toEqual(a.body.error);
    expect(c.body.error).toEqual(a.body.error);
  });
  it("validates the request shape", async () => {
    await api.post(`${base}/auth/login`).send({ identifier: email }).expect(400);
  });
  it("has no OTP endpoints", async () => {
    for (const p of ["verify-phone", "resend-otp", "verify-otp"]) await api.post(`${base}/auth/${p}`).send({}).expect(404);
  });
});

describe("refresh rotation & logout", () => {
  it("rotates refresh tokens, stores only hashes, and detects reuse", async () => {
    const { body } = await registerWith({ email: randEmail() });
    const { refreshToken } = body.data.tokens;
    expect(await prisma.refreshToken.count({ where: { tokenHash: sha256(refreshToken) } })).toBe(1);
    expect(await prisma.refreshToken.count({ where: { tokenHash: refreshToken } })).toBe(0);

    const r1 = await api.post(`${base}/auth/refresh`).send({ refreshToken }).expect(200);
    expect(r1.body.data.refreshToken).not.toBe(refreshToken);
    await api.post(`${base}/auth/refresh`).send({ refreshToken }).expect(401); // reuse => whole chain revoked
    await api.post(`${base}/auth/refresh`).send({ refreshToken: r1.body.data.refreshToken }).expect(401);
  });
  it("logout revokes the refresh token", async () => {
    const { body } = await registerWith({ email: randEmail() });
    const { refreshToken } = body.data.tokens;
    await api.post(`${base}/auth/logout`).send({ refreshToken }).expect(200);
    await api.post(`${base}/auth/refresh`).send({ refreshToken }).expect(401);
  });
});

describe("forgot / reset password (email)", () => {
  it("resets via a single-use token and revokes existing sessions", async () => {
    const email = randEmail();
    const reg = await registerWith({ email });
    await api.post(`${base}/auth/forgot-password`).send({ email }).expect(200);
    const token = tokenFromMail(email);
    expect(await prisma.passwordResetToken.count({ where: { tokenHash: token } })).toBe(0); // only the hash is stored

    await api.post(`${base}/auth/reset-password`).send({ token, newPassword: "NewPassw0rd" }).expect(200);
    const again = await api.post(`${base}/auth/reset-password`).send({ token, newPassword: "Another1Pass" }).expect(400);
    expect(again.body.error.code).toBe("INVALID_RESET_TOKEN");

    await api.post(`${base}/auth/login`).send({ identifier: email, password: PASSWORD }).expect(401);
    await api.post(`${base}/auth/login`).send({ identifier: email, password: "NewPassw0rd" }).expect(200);
    await api.post(`${base}/auth/refresh`).send({ refreshToken: reg.body.data.tokens.refreshToken }).expect(401);
  });
  it("rejects expired and unknown tokens", async () => {
    const email = randEmail();
    await registerWith({ email });
    await api.post(`${base}/auth/forgot-password`).send({ email }).expect(200);
    const token = tokenFromMail(email);
    await prisma.passwordResetToken.updateMany({ where: { tokenHash: sha256(token) }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await api.post(`${base}/auth/reset-password`).send({ token, newPassword: "NewPassw0rd" }).expect(400);
    await api.post(`${base}/auth/reset-password`).send({ token: "x".repeat(60), newPassword: "NewPassw0rd" }).expect(400);
  });
  it("does not reveal whether an account exists, and has no mobile-only reset path", async () => {
    const r = await api.post(`${base}/auth/forgot-password`).send({ email: randEmail() }).expect(200);
    expect(r.body.data).toEqual({ sent: true });
    // A mobile-only account has no email to receive a reset, and phone identifiers are rejected.
    await api.post(`${base}/auth/forgot-password`).send({ email: "+919876543210" }).expect(400);
  });
});

describe("Google sign-in", () => {
  it("rejects an unverifiable token", async () => {
    setGoogleVerifier(null);
    const r = await api.post(`${base}/auth/google`).send({ idToken: "x".repeat(40) });
    expect([401, 503]).toContain(r.status); // 503 when no client id configured, 401 otherwise
  });
  it("creates a Google user from a verified token and never merges by email", async () => {
    const sub = `g-${uid()}`;
    createdGoogleIds.push(sub);
    const email = randEmail();
    setGoogleVerifier(async () => ({ sub, email, emailVerified: true, name: "Gee User" }));
    const r = await api.post(`${base}/auth/google`).send({ idToken: "t".repeat(40), language: "ur" }).expect(200);
    expect(r.body.data.user.authProvider).toBe("GOOGLE");
    expect(r.body.data.settings.language).toBe("ur");
    await api.post(`${base}/auth/google`).send({ idToken: "t".repeat(40) }).expect(200); // same account on repeat
    // Google-only accounts have no password: password login must fail.
    await api.post(`${base}/auth/login`).send({ identifier: email, password: PASSWORD }).expect(401);

    const sub2 = `${sub}-b`;
    createdGoogleIds.push(sub2);
    setGoogleVerifier(async () => ({ sub: sub2, email, emailVerified: true, name: "Other" }));
    const c = await api.post(`${base}/auth/google`).send({ idToken: "t".repeat(40) }).expect(409);
    expect(c.body.error.code).toBe("EMAIL_IN_USE");
    setGoogleVerifier(null);
  });
});

describe("database constraints", () => {
  it("rejects a user with no email, phone or Google id", async () => {
    await expect(prisma.user.create({ data: { fullName: "Nobody", authProvider: "PASSWORD", passwordHash: "x" } })).rejects.toThrow();
  });
});

describe("profile & settings authorization", () => {
  it("only exposes and edits the caller's own data", async () => {
    const a = (await registerWith({ email: randEmail(), fullName: "User A" })).body.data;
    const b = (await registerWith({ email: randEmail(), fullName: "User B" })).body.data;
    const authA = { Authorization: `Bearer ${a.tokens.accessToken}` };
    const authB = { Authorization: `Bearer ${b.tokens.accessToken}` };

    const meA = await api.get(`${base}/users/me`).set(authA).expect(200);
    expect(meA.body.data.user.id).toBe(a.user.id);
    expect(JSON.stringify(meA.body)).not.toMatch(/passwordHash|refresh/i);

    const newEmail = randEmail();
    await api.patch(`${base}/users/me`).set(authA).send({ fullName: "Renamed A", email: newEmail }).expect(200);
    const meB = await api.get(`${base}/users/me`).set(authB).expect(200);
    expect(meB.body.data.user.fullName).toBe("User B");
    const again = await api.get(`${base}/users/me`).set(authA).expect(200);
    expect(again.body.data.user).toMatchObject({ fullName: "Renamed A", email: newEmail, isEmailVerified: false });

    await api.patch(`${base}/users/me`).set(authB).send({ email: newEmail }).expect(409);
    await api.patch(`${base}/users/me`).set(authB).send({}).expect(400);
  });
  it("does not let a email-only user clear their only identifier", async () => {
    const u = (await registerWith({ email: randEmail() })).body.data;
    const r = await api.patch(`${base}/users/me`).set({ Authorization: `Bearer ${u.tokens.accessToken}` }).send({ email: null });
    expect(r.status).toBe(400);
  });
  it("updates and persists language/theme, rejecting invalid values", async () => {
    const { tokens } = (await registerWith({ email: randEmail() })).body.data;
    const h = { Authorization: `Bearer ${tokens.accessToken}` };
    await api.patch(`${base}/users/settings`).set(h).send({ language: "ml", theme: "DARK", timezone: "Asia/Kolkata" }).expect(200);
    const s = await api.get(`${base}/users/settings`).set(h).expect(200);
    expect(s.body.data).toEqual({ language: "ml", theme: "DARK", timezone: "Asia/Kolkata" });
    await api.patch(`${base}/users/settings`).set(h).send({ language: "fr" }).expect(400);
    await api.patch(`${base}/users/settings`).set(h).send({ theme: "NEON" }).expect(400);
    await api.patch(`${base}/users/settings`).set(h).send({ timezone: "Mars/Base" }).expect(400);
    await api.get(`${base}/users/settings`).expect(401);
  });
});
