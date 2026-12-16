import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

const api = request(app);
const base = "/api/v1";
const day = "2026-03-20";
const stamp = Date.now().toString(36);

async function signUp(tag: string) {
  const email = `p5_${tag}_${stamp}@example.com`;
  const res = await api.post(`${base}/auth/register`).send({ fullName: "Phase Five", email, password: "Passw0rdOK" });
  const token = res.body.data.tokens.accessToken as string;
  return { email, token, user: res.body.data.user, auth: (r: request.Test) => r.set("Authorization", `Bearer ${token}`) };
}

describe("phase 5: profile, salah details, stats", () => {
  let male: Awaited<ReturnType<typeof signUp>>;
  let female: Awaited<ReturnType<typeof signUp>>;
  beforeAll(async () => {
    male = await signUp("m");
    female = await signUp("f");
  });
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: [male.email, female.email] } } });
    await prisma.$disconnect();
  });

  it("new users have no gender and no chosen madhab", () => {
    expect(male.user.gender).toBeNull();
    expect(male.user.madhabSet).toBe(false);
  });
  it("validates and saves gender, and returns it after a fresh /me", async () => {
    expect((await male.auth(api.patch(`${base}/users/me`)).send({ gender: "OTHER" })).status).toBe(400);
    expect((await male.auth(api.patch(`${base}/users/me`)).send({ gender: "MALE" })).body.data.gender).toBe("MALE");
    expect((await female.auth(api.patch(`${base}/users/me`)).send({ gender: "FEMALE" })).body.data.gender).toBe("FEMALE");
    expect((await male.auth(api.get(`${base}/users/me`))).body.data.user.gender).toBe("MALE");
  });
  it("marks the madhab as chosen only when the user saves one", async () => {
    expect((await male.auth(api.get(`${base}/prayer/settings`))).body.data.madhabSet).toBe(false);
    await male.auth(api.patch(`${base}/prayer/settings`)).send({ method: "KARACHI" }); // other settings must not count as a madhab choice
    expect((await male.auth(api.get(`${base}/users/me`))).body.data.user.madhabSet).toBe(false);
    const r = await male.auth(api.patch(`${base}/prayer/settings`)).send({ madhab: "HANAFI" });
    expect(r.body.data).toMatchObject({ madhab: "HANAFI", madhabSet: true });
    expect((await male.auth(api.get(`${base}/users/me`))).body.data.user.madhabSet).toBe(true);
  });
  it("stores place and manner independently for male users and keeps them on re-save", async () => {
    let r = await male.auth(api.put(`${base}/salah/${day}/FAJR`)).send({ status: "COMPLETED", place: "HOME", manner: "SOLO" });
    expect(r.body.data.prayers[0]).toMatchObject({ prayer: "FAJR", status: "COMPLETED", place: "HOME", manner: "SOLO" });
    r = await male.auth(api.put(`${base}/salah/${day}/FAJR`)).send({ status: "COMPLETED", place: "MASJID" }); // manner omitted = kept
    expect(r.body.data.prayers[0]).toMatchObject({ place: "MASJID", manner: "SOLO" });
    r = await male.auth(api.put(`${base}/salah/${day}/FAJR`)).send({ status: "COMPLETED", manner: null });
    expect(r.body.data.prayers[0]).toMatchObject({ place: "MASJID", manner: null });
    expect(await prisma.salahRecord.count({ where: { userId: male.user.id, date: new Date(`${day}T00:00:00Z`), prayer: "FAJR" } })).toBe(1);
  });
  it("completing without details is allowed, and missed clears them", async () => {
    let r = await male.auth(api.put(`${base}/salah/${day}/DHUHR`)).send({ status: "COMPLETED" });
    expect(r.body.data.prayers[1]).toMatchObject({ status: "COMPLETED", place: null, manner: null });
    await male.auth(api.put(`${base}/salah/${day}/DHUHR`)).send({ status: "COMPLETED", place: "HOME", manner: "JAMAAH" });
    r = await male.auth(api.put(`${base}/salah/${day}/DHUHR`)).send({ status: "MISSED" });
    expect(r.body.data.prayers[1]).toMatchObject({ status: "MISSED", place: null, manner: null });
  });
  it("rejects invalid detail values", async () => {
    expect((await male.auth(api.put(`${base}/salah/${day}/ASR`)).send({ status: "COMPLETED", place: "MOSQUE" })).status).toBe(400);
  });
  it("never stores details for female users", async () => {
    const r = await female.auth(api.put(`${base}/salah/${day}/FAJR`)).send({ status: "COMPLETED", place: "MASJID", manner: "JAMAAH" });
    expect(r.body.data.prayers[0]).toMatchObject({ status: "COMPLETED", place: null, manner: null });
  });
  it("stats match stored records; breakdown only for male users", async () => {
    await male.auth(api.put(`${base}/salah/${day}/ISHA`)).send({ status: "COMPLETED", place: "MASJID", manner: "JAMAAH" });
    const m = (await male.auth(api.get(`${base}/stats?date=${day}&days=7`))).body.data;
    expect(m.salah).toMatchObject({ completed: 2, missed: 1, total: 35 });
    expect(m.salah.daily).toHaveLength(7);
    expect(m.salah.details.place).toEqual({ MASJID: 2, HOME: 0, unspecified: 0 });
    expect(m.salah.details.manner).toEqual({ JAMAAH: 1, SOLO: 0, unspecified: 1 });
    const f = (await female.auth(api.get(`${base}/stats?date=${day}&days=7`))).body.data;
    expect(f.salah.completed).toBe(1);
    expect(f.salah.details).toBeNull();
  });
  it("dhikr and habit statistics come from stored sessions and records", async () => {
    await male.auth(api.get(`${base}/habits?date=${day}`)); // seeds starter habits
    const habits = (await male.auth(api.get(`${base}/habits?date=${day}`))).body.data.habits as { id: string }[];
    await male.auth(api.put(`${base}/habits/${habits[0]!.id}/progress`)).send({ date: day, completed: true });
    const list = (await male.auth(api.get(`${base}/dhikr`))).body.data.builtIn as { id: string }[];
    await male.auth(api.post(`${base}/dhikr/sessions`)).send({ dhikrId: list[0]!.id, count: 33, targetCount: 33, date: day, clientId: "11111111-1111-4111-8111-111111111111" });
    const s = (await male.auth(api.get(`${base}/stats?date=${day}&days=7`))).body.data;
    expect(s.dhikr).toMatchObject({ allTimeCount: 33, rangeCount: 33, todayCount: 33 });
    expect(s.dhikr.target).toMatchObject({ sessionsWithTarget: 1, reached: 1, percent: 100 });
    expect(s.dhikr.top[0].count).toBe(33);
    expect(s.habits.daily.at(-1).completed).toBe(1);
    expect(s.habits.consistencyPercent).toBe(14); // 1 of 7 days
  });
  it("stats require auth and validate the range", async () => {
    expect((await api.get(`${base}/stats`)).status).toBe(401);
    expect((await male.auth(api.get(`${base}/stats?days=500`))).status).toBe(400);
  });
});
