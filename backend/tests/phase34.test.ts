import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { computeDay, type CalcInput } from "../src/modules/prayer/prayer.calc.js";

const api = request(app);
const base = "/api/v1";
const email = `p34_${Date.now().toString(36)}@example.com`;
const minutes = (iso: string) => new Date(iso).getTime() / 60000;
const hm = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

const makkah: CalcInput = { latitude: 21.4225, longitude: 39.8262, timezone: "Asia/Riyadh", method: "UMM_AL_QURA", madhab: "SHAFI", fajrAngle: null, ishaAngle: null, ishaInterval: null, adj: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } };
const london: CalcInput = { ...makkah, latitude: 51.5074, longitude: -0.1278, timezone: "Europe/London", method: "MUSLIM_WORLD_LEAGUE" };

describe("prayer calculation", () => {
  it("orders the day and renders local time in the location zone", () => {
    const t = computeDay("2026-03-20", makkah);
    const order = ["FAJR", "SUNRISE", "DHUHR", "ASR", "MAGHRIB", "ISHA"] as const;
    for (let i = 1; i < order.length; i++) expect(minutes(t[order[i]].time)).toBeGreaterThan(minutes(t[order[i - 1]].time));
    expect(hm(t.DHUHR.local)).toBeGreaterThan(12 * 60); // Makkah solar noon is just after 12:00 (UTC+3)
    expect(hm(t.DHUHR.local)).toBeLessThan(12 * 60 + 40);
    expect(minutes(t.ISHA.time) - minutes(t.MAGHRIB.time)).toBe(90); // Umm al-Qura: Isha = Maghrib + 90 min
  });
  it("Hanafi Asr is later than Shafi, other prayers unchanged", () => {
    const s = computeDay("2026-06-21", london);
    const h = computeDay("2026-06-21", { ...london, madhab: "HANAFI" });
    expect(minutes(h.ASR.time)).toBeGreaterThan(minutes(s.ASR.time) + 30);
    expect(h.DHUHR.time).toBe(s.DHUHR.time);
    expect(h.MAGHRIB.time).toBe(s.MAGHRIB.time);
  });
  it("methods differ and minute adjustments apply", () => {
    const ny = { ...london, latitude: 40.71, longitude: -74.0, timezone: "America/New_York" };
    const a = computeDay("2026-03-20", ny);
    const b = computeDay("2026-03-20", { ...ny, method: "EGYPTIAN" });
    expect(b.FAJR.time).not.toBe(a.FAJR.time);
    const c = computeDay("2026-03-20", { ...ny, adj: { ...ny.adj, dhuhr: 5 } });
    expect(minutes(c.DHUHR.time) - minutes(a.DHUHR.time)).toBe(5);
  });
  it("handles daylight saving: London Dhuhr is ~12:00 local in winter and ~13:00 local in summer", () => {
    const w = computeDay("2026-01-15", london);
    const s = computeDay("2026-07-15", london);
    expect(hm(w.DHUHR.local)).toBeGreaterThan(11 * 60 + 55);
    expect(hm(w.DHUHR.local)).toBeLessThan(12 * 60 + 20);
    expect(hm(s.DHUHR.local)).toBeGreaterThan(13 * 60);
    expect(hm(s.DHUHR.local)).toBeLessThan(13 * 60 + 15);
  });
  it("different time zones give the same day at different instants", () => {
    const k = computeDay("2026-03-20", { ...makkah, latitude: 11.25, longitude: 75.78, timezone: "Asia/Kolkata", method: "KARACHI" });
    expect(hm(k.DHUHR.local)).toBeGreaterThan(12 * 60);
    expect(hm(k.DHUHR.local)).toBeLessThan(12 * 60 + 45);
  });
  it("stays valid at high latitude in summer", () => {
    const t = computeDay("2026-06-21", { ...london, latitude: 64.14, longitude: -21.9, timezone: "Atlantic/Reykjavik" });
    expect(Number.isNaN(minutes(t.ISHA.time))).toBe(false);
  });
});

describe("phase 3+4 API", () => {
  let token = "";
  const auth = (r: request.Test) => r.set("Authorization", `Bearer ${token}`);
  beforeAll(async () => {
    const res = await api.post(`${base}/auth/register`).send({ fullName: "Phase Three", email, password: "Passw0rdOK" });
    token = res.body.data.tokens.accessToken;
  });
  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it("requires auth", async () => {
    for (const u of ["/location", "/prayer/settings", "/notifications/prayers", "/reminders"]) expect((await api.get(base + u)).status).toBe(401);
  });
  it("prayer times need a location, then work with a manual one", async () => {
    expect((await auth(api.get(`${base}/prayer/times?date=2026-03-20`))).body.error.code).toBe("LOCATION_REQUIRED");
    const save = await auth(api.put(`${base}/location`)).send({ mode: "MANUAL", city: "Kozhikode", region: "Kerala", country: "India", countryCode: "IN", latitude: 11.248, longitude: 75.78, timezone: "Asia/Kolkata" });
    expect(save.status).toBe(200);
    expect(save.body.data.timezone).toBe("Asia/Kolkata");
    const t = await auth(api.get(`${base}/prayer/times?date=2026-03-20`));
    expect(t.status).toBe(200);
    expect(Object.keys(t.body.data.times)).toEqual(["FAJR", "SUNRISE", "DHUHR", "ASR", "MAGHRIB", "ISHA"]);
    const r = await auth(api.get(`${base}/prayer/times/range?from=2026-03-20&days=3`));
    expect(r.body.data.days).toHaveLength(3);
  });
  it("rejects a bad timezone and bad coordinates", async () => {
    expect((await auth(api.put(`${base}/location`)).send({ mode: "MANUAL", city: "X", latitude: 1, longitude: 1, timezone: "Not/AZone" })).status).toBe(400);
    expect((await auth(api.put(`${base}/location`)).send({ mode: "AUTO", latitude: 120, longitude: 1 })).status).toBe(400);
  });
  it("updates method and madhab and changes the output", async () => {
    const before = (await auth(api.get(`${base}/prayer/times?date=2026-03-20`))).body.data.times;
    const up = await auth(api.patch(`${base}/prayer/settings`)).send({ method: "KARACHI", madhab: "HANAFI", adjustments: { FAJR: 2 } });
    expect(up.body.data).toMatchObject({ method: "KARACHI", madhab: "HANAFI", adjustments: { FAJR: 2 } });
    const after = (await auth(api.get(`${base}/prayer/times?date=2026-03-20`))).body.data.times;
    expect(after.ASR.time).not.toBe(before.ASR.time);
  });
  it("stores per-prayer notification settings", async () => {
    const r = await auth(api.put(`${base}/notifications/prayers/FAJR`)).send({ enabled: true, minutesBefore: 15, sound: "SILENT" });
    expect(r.body.data).toMatchObject({ prayer: "FAJR", enabled: true, minutesBefore: 15, sound: "SILENT", atPrayerTime: true });
    const list = await auth(api.get(`${base}/notifications/prayers`));
    expect(list.body.data).toHaveLength(5);
    expect((await auth(api.put(`${base}/notifications/prayers/SUNRISE`)).send({ enabled: true })).status).toBe(400);
  });
  it("reminder CRUD with recurrence validation", async () => {
    const bad = await auth(api.post(`${base}/reminders`)).send({ type: "CUSTOM", title: "x", timeOfDay: "06:30", recurrence: "WEEKLY", weekdays: [1, 2] });
    expect(bad.status).toBe(400);
    const c = await auth(api.post(`${base}/reminders`)).send({ type: "ADHKAR", title: "Morning Adhkar", timeOfDay: "06:30", recurrence: "DAYS", weekdays: [5, 1, 1], adhkarCategory: "morning" });
    expect(c.status).toBe(201);
    expect(c.body.data.weekdays).toEqual([1, 5]);
    const id = c.body.data.id;
    const u = await auth(api.patch(`${base}/reminders/${id}`)).send({ enabled: false, recurrence: "DAILY" });
    expect(u.body.data).toMatchObject({ enabled: false, recurrence: "DAILY", weekdays: [] });
    expect((await auth(api.post(`${base}/reminders`)).send({ type: "HABIT", title: "h", timeOfDay: "07:00", recurrence: "DAILY", habitId: "00000000-0000-4000-8000-000000000000" })).status).toBe(404);
    expect((await auth(api.delete(`${base}/reminders/${id}`))).body.data.deleted).toBe(true);
    expect((await auth(api.delete(`${base}/reminders/${id}`))).status).toBe(404);
  });
  it("countries and city search", async () => {
    const c = await auth(api.get(`${base}/location/countries?lang=en`));
    expect(c.body.data.find((x: { code: string }) => x.code === "IN").name).toBe("India");
    const s = await auth(api.get(`${base}/location/search?q=Kozhikode&countryCode=IN`));
    expect(s.status).toBe(200);
    expect(s.body.data[0].timezone).toBe("Asia/Kolkata");
  });
});
