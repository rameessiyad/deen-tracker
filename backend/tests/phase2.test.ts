import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { syncContent } from "../src/modules/content/content.sync.js";
import { addDays, todayIn } from "../src/utils/date.js";

const api = request(app);
const base = "/api/v1";
const emails: string[] = [];
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

async function newUser(timezone?: string) {
  const email = `p2_${uid()}@example.com`;
  emails.push(email);
  const res = await api.post(`${base}/auth/register`).send({ fullName: "Phase Two", email, password: "Passw0rdOK" });
  expect(res.status).toBe(201);
  const token: string = res.body.data.tokens.accessToken;
  if (timezone) await api.patch(`${base}/users/settings`).set("Authorization", `Bearer ${token}`).send({ timezone });
  const auth = (r: request.Test) => r.set("Authorization", `Bearer ${token}`);
  return { token, auth, get: (u: string) => auth(api.get(base + u)), put: (u: string, b: object) => auth(api.put(base + u)).send(b), post: (u: string, b: object = {}) => auth(api.post(base + u)).send(b), patch: (u: string, b: object) => auth(api.patch(base + u)).send(b), del: (u: string) => auth(api.delete(base + u)) };
}

const today = todayIn("UTC");
let a: Awaited<ReturnType<typeof newUser>>;
let b: Awaited<ReturnType<typeof newUser>>;

beforeAll(async () => {
  await syncContent();
  a = await newUser();
  b = await newUser();
});
afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
  await prisma.$disconnect();
});

describe("auth protection", () => {
  it.each(["/salah/day?date=" + today, "/dhikr", "/adhkar/categories?date=" + today, "/habits", "/dashboard"])("GET %s requires a token", async (u) => {
    expect((await api.get(base + u)).status).toBe(401);
  });
});

describe("date helpers", () => {
  it("computes the local day for a time zone, not the UTC day", () => {
    const instant = new Date("2026-03-10T22:30:00Z");
    expect(todayIn("UTC", instant)).toBe("2026-03-10");
    expect(todayIn("Asia/Kolkata", instant)).toBe("2026-03-11"); // UTC+5:30
    expect(todayIn("America/Los_Angeles", instant)).toBe("2026-03-10");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("rejects malformed and impossible dates", async () => {
    expect((await a.get("/salah/day?date=2026-02-30")).status).toBe(400);
    expect((await a.get("/salah/day?date=yesterday")).status).toBe(400);
  });
});

describe("Salah", () => {
  const d1 = addDays(today, -1);
  it("defaults every prayer to pending", async () => {
    const r = await a.get(`/salah/day?date=${today}`);
    expect(r.body.data.prayers.map((p: { status: string }) => p.status)).toEqual(Array(5).fill("PENDING"));
    expect(r.body.data.completed).toBe(0);
  });
  it("updates, switches and clears a status without creating duplicates", async () => {
    let r = await a.put(`/salah/${d1}/FAJR`, { status: "COMPLETED" });
    expect(r.status).toBe(200);
    await a.put(`/salah/${d1}/DHUHR`, { status: "MISSED" });
    await a.put(`/salah/${d1}/ASR`, { status: "COMPLETED" });
    r = await a.put(`/salah/${d1}/FAJR`, { status: "MISSED" });
    expect(r.body.data.completed).toBe(1);
    expect(r.body.data.missed).toBe(2);
    await a.put(`/salah/${d1}/FAJR`, { status: "COMPLETED" });
    await a.put(`/salah/${d1}/FAJR`, { status: "COMPLETED" });
    expect(await prisma.salahRecord.count({ where: { user: { email: emails[0] }, prayer: "FAJR" } })).toBe(1);
    r = await a.put(`/salah/${d1}/DHUHR`, { status: "PENDING" });
    expect(r.body.data.prayers.find((p: { prayer: string }) => p.prayer === "DHUHR").status).toBe("PENDING");
  });
  it("keeps days separate and is private per user", async () => {
    expect((await a.get(`/salah/day?date=${today}`)).body.data.completed).toBe(0);
    expect((await b.get(`/salah/day?date=${d1}`)).body.data.completed).toBe(0);
  });
  it("rejects future dates and invalid prayers", async () => {
    expect((await a.put(`/salah/${addDays(today, 5)}/FAJR`, { status: "COMPLETED" })).status).toBe(400);
    expect((await a.put(`/salah/${d1}/TAHAJJUD`, { status: "COMPLETED" })).status).toBe(400);
    expect((await a.put(`/salah/${d1}/FAJR`, { status: "DONE" })).status).toBe(400);
  });
  it("computes daily, weekly, monthly and overall stats", async () => {
    await a.put(`/salah/${today}/ISHA`, { status: "COMPLETED" });
    const r = await a.get(`/salah/stats?date=${today}`);
    const s = r.body.data;
    expect(s.day.completed).toBe(1);
    expect(s.week.completed).toBe(3); // FAJR + ASR yesterday, ISHA today
    expect(s.week.days).toHaveLength(7);
    expect(s.week.percent).toBe(Math.round((3 / 35) * 100));
    expect(s.overall.completed).toBe(3);
    expect(s.overall.missed).toBe(0);
    expect(s.overall.trackedDays).toBe(2);
    expect(s.overall.percent).toBe(30);
    expect(s.month.days.length).toBeGreaterThanOrEqual(28);
  });
  it("pages through history, newest first", async () => {
    const r = await a.get(`/salah/history?before=${today}&limit=3`);
    expect(r.body.data.days.map((d: { date: string }) => d.date)).toEqual([addDays(today, -1), addDays(today, -2), addDays(today, -3)]);
    expect(r.body.data.days[0].completed).toBe(2);
    expect(r.body.data.nextBefore).toBeNull();
  });
});

describe("Dhikr", () => {
  let subhan: string;
  let customId: string;
  it("lists built-in dhikr with sources", async () => {
    const r = await a.get("/dhikr");
    expect(r.body.data.builtIn.length).toBe(7);
    const s = r.body.data.builtIn.find((d: { slug: string }) => d.slug === "subhanallah");
    subhan = s.id;
    expect(s.arabic).toBeTruthy();
    expect(s.source).toBeTruthy();
    expect(r.body.data.custom).toEqual([]);
  });
  it("creates, updates and deletes custom dhikr, privately", async () => {
    let r = await a.post("/dhikr", { transliteration: "Hasbunallah", arabic: "", translation: "Allah is sufficient for us", targetCount: 50 });
    expect(r.status).toBe(201);
    expect(r.body.data.arabic).toBeNull();
    customId = r.body.data.id;
    r = await a.patch(`/dhikr/${customId}`, { targetCount: 70 });
    expect(r.body.data.targetCount).toBe(70);
    expect((await b.get("/dhikr")).body.data.custom).toEqual([]);
    expect((await b.patch(`/dhikr/${customId}`, { targetCount: 1 })).status).toBe(404);
    expect((await b.del(`/dhikr/${customId}`)).status).toBe(404);
    expect((await a.post("/dhikr", { arabic: "x" })).status).toBe(400);
  });
  it("protects built-in dhikr from edits and deletion", async () => {
    const e = await a.patch(`/dhikr/${subhan}`, { transliteration: "hacked" });
    expect(e.status).toBe(403);
    expect(e.body.error.code).toBe("BUILTIN_READONLY");
    expect((await a.del(`/dhikr/${subhan}`)).status).toBe(403);
  });
  it("saves sessions idempotently and totals them per day", async () => {
    const clientId = randomUUID();
    const body = { dhikrId: subhan, count: 33, targetCount: 33, date: today, clientId };
    const r1 = await a.post("/dhikr/sessions", body);
    const r2 = await a.post("/dhikr/sessions", body);
    expect(r1.status).toBe(201);
    expect(r2.body.data.id).toBe(r1.body.data.id);
    await a.post("/dhikr/sessions", { dhikrId: customId, count: 50, date: today });
    await a.post("/dhikr/sessions", { dhikrId: subhan, count: 10, date: addDays(today, -1) });
    const t = await a.get(`/dhikr/total?date=${today}`);
    expect(t.body.data).toMatchObject({ totalCount: 83, sessionCount: 2 });
    const d = await a.get("/dhikr/daily");
    expect(d.body.data.days[0]).toMatchObject({ date: today, totalCount: 83 });
    expect(d.body.data.days[1]).toMatchObject({ date: addDays(today, -1), totalCount: 10 });
    const list = await a.get("/dhikr/sessions?limit=2");
    expect(list.body.data.items).toHaveLength(2);
    expect(list.body.data.nextCursor).toBeTruthy();
    const page2 = await a.get(`/dhikr/sessions?limit=2&cursor=${list.body.data.nextCursor}`);
    expect(page2.body.data.items).toHaveLength(1);
    expect((await b.get(`/dhikr/total?date=${today}`)).body.data.totalCount).toBe(0);
  });
  it("cannot save a session for someone else's custom dhikr or an invalid count", async () => {
    expect((await b.post("/dhikr/sessions", { dhikrId: customId, count: 5, date: today })).status).toBe(404);
    expect((await a.post("/dhikr/sessions", { dhikrId: subhan, count: 0, date: today })).status).toBe(400);
  });
  it("keeps history when a custom dhikr is deleted", async () => {
    expect((await a.del(`/dhikr/${customId}`)).status).toBe(200);
    const list = await a.get("/dhikr/sessions?limit=10");
    const kept = list.body.data.items.find((i: { name: string }) => i.name === "Hasbunallah");
    expect(kept).toMatchObject({ count: 50, dhikrId: null });
    expect((await a.get(`/dhikr/total?date=${today}`)).body.data.totalCount).toBe(83);
  });
});

describe("Adhkar", () => {
  it("lists categories with totals and zero progress", async () => {
    const r = await a.get(`/adhkar/categories?date=${today}`);
    const keys = r.body.data.categories.map((c: { key: string }) => c.key);
    expect(keys).toEqual(["morning", "evening", "dailyDuas", "beforeSleep", "afterWaking", "general"]);
    expect(r.body.data.categories.every((c: { completed: number; total: number }) => c.completed === 0 && c.total > 0)).toBe(true);
  });
  it("tracks repetitions and completion per day", async () => {
    const items = (await a.get(`/adhkar/categories/morning/items?date=${today}`)).body.data.items;
    const triple = items.find((i: { repetitions: number }) => i.repetitions === 3);
    let r = await a.put(`/adhkar/items/${triple.id}/completion`, { date: today, count: 2 });
    expect(r.body.data).toMatchObject({ count: 2, completed: false });
    r = await a.put(`/adhkar/items/${triple.id}/completion`, { date: today, count: 99 });
    expect(r.body.data).toMatchObject({ count: 3, completed: true }); // capped
    const cats = (await a.get(`/adhkar/categories?date=${today}`)).body.data.categories;
    expect(cats.find((c: { key: string }) => c.key === "morning").completed).toBe(1);
    // a new local day starts fresh, history stays
    const yesterday = (await a.get(`/adhkar/categories?date=${addDays(today, -1)}`)).body.data.categories;
    expect(yesterday.find((c: { key: string }) => c.key === "morning").completed).toBe(0);
    await a.put(`/adhkar/items/${triple.id}/completion`, { date: addDays(today, -1), count: 3 });
    const h = await a.get("/adhkar/history");
    expect(h.body.data.days[0]).toMatchObject({ date: addDays(today, -1), completed: 1 });
    expect((await b.get(`/adhkar/categories?date=${today}`)).body.data.categories[0].completed).toBe(0);
  });
  it("can un-complete and rejects bad input", async () => {
    const items = (await a.get(`/adhkar/categories/afterWaking/items?date=${today}`)).body.data.items;
    await a.put(`/adhkar/items/${items[0].id}/completion`, { date: today, count: 1 });
    const r = await a.put(`/adhkar/items/${items[0].id}/completion`, { date: today, count: 0 });
    expect(r.body.data.completed).toBe(false);
    expect((await a.put(`/adhkar/items/${randomUUID()}/completion`, { date: today, count: 1 })).status).toBe(404);
    expect((await a.get(`/adhkar/categories/nope/items?date=${today}`)).status).toBe(400);
  });
  it("every item has Arabic text and a source", async () => {
    for (const key of ["morning", "evening", "dailyDuas", "beforeSleep", "afterWaking", "general"]) {
      const items = (await a.get(`/adhkar/categories/${key}/items?date=${today}`)).body.data.items;
      expect(items.length).toBeGreaterThan(0);
      for (const i of items) {
        expect(i.arabic.length).toBeGreaterThan(0);
        expect(i.source.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("Habits", () => {
  let simple: string;
  let counter: string;
  it("seeds the starter habits once", async () => {
    const r = await a.get(`/habits?date=${today}`);
    expect(r.body.data.total).toBe(6);
    expect(r.body.data.habits.map((h: { templateKey: string }) => h.templateKey)).toContain("salawat");
    expect((await a.get(`/habits?date=${today}`)).body.data.total).toBe(6);
    expect(await prisma.dailyHabit.count({ where: { user: { email: emails[0] } } })).toBe(6);
  });
  it("creates custom habits (simple and count) and validates", async () => {
    let r = await a.post("/habits", { name: "Morning walk", category: "SUNNAH", trackingType: "SIMPLE", targetCount: 5 });
    expect(r.status).toBe(201);
    expect(r.body.data.targetCount).toBeNull(); // ignored for simple habits
    simple = r.body.data.id;
    r = await a.post("/habits", { name: "Read Quran pages", description: "  ", category: "KNOWLEDGE", trackingType: "COUNT", targetCount: 3 });
    counter = r.body.data.id;
    expect(r.body.data.description).toBeNull();
    expect((await a.post("/habits", { name: "", category: "OTHER" })).status).toBe(400);
    expect((await a.post("/habits", { name: "x", category: "BAD" })).status).toBe(400);
  });
  it("saves simple and count-based progress and computes the percentage", async () => {
    let r = await a.put(`/habits/${simple}/progress`, { date: today, completed: true });
    expect(r.body.data).toMatchObject({ completed: true, count: 1 });
    r = await a.put(`/habits/${counter}/progress`, { date: today, count: 2 });
    expect(r.body.data.completed).toBe(false);
    r = await a.put(`/habits/${counter}/progress`, { date: today, count: 3 });
    expect(r.body.data.completed).toBe(true);
    const day = (await a.get(`/habits?date=${today}`)).body.data;
    expect(day).toMatchObject({ completed: 2, total: 8, percent: 25 });
    expect((await a.put(`/habits/${simple}/progress`, { date: today, count: 2 })).status).toBe(400);
    expect((await b.put(`/habits/${simple}/progress`, { date: today, completed: true })).status).toBe(404);
  });
  it("shows only habits that existed on a past day, and keeps history", async () => {
    expect((await a.get(`/habits?date=${addDays(today, -3)}`)).body.data.total).toBe(0);
    await a.put(`/habits/${simple}/progress`, { date: today, completed: false });
    expect((await a.get(`/habits?date=${today}`)).body.data.completed).toBe(1);
  });
  it("renames starter habits (dropping the template key) and edits custom ones", async () => {
    const starter = (await a.get(`/habits?date=${today}`)).body.data.habits.find((h: { templateKey: string }) => h.templateKey === "dua");
    const r = await a.patch(`/habits/${starter.id}`, { name: "Dua after Fajr" });
    expect(r.body.data.templateKey).toBeNull();
    const c = await a.patch(`/habits/${counter}`, { targetCount: 10 });
    expect(c.body.data.targetCount).toBe(10);
    expect((await b.patch(`/habits/${counter}`, { name: "nope" })).status).toBe(404);
  });
  it("archives (hidden today, history kept), restores, and deletes while keeping records", async () => {
    await a.post(`/habits/${counter}/archive`);
    expect((await a.get(`/habits?date=${today}`)).body.data.habits.find((h: { id: string }) => h.id === counter)).toBeUndefined();
    expect((await a.get(`/habits/archived`)).body.data.habits).toHaveLength(1);
    await a.post(`/habits/${counter}/restore`);
    expect((await a.get(`/habits?date=${today}`)).body.data.habits.find((h: { id: string }) => h.id === counter)).toBeDefined();
    await a.del(`/habits/${simple}`);
    expect((await a.get(`/habits/${simple}`)).status).toBe(404);
    const rec = await prisma.habitRecord.findFirst({ where: { user: { email: emails[0] }, habitName: "Read Quran pages" } });
    expect(rec).not.toBeNull();
  });
  it("reports history", async () => {
    await a.put(`/habits/${counter}/progress`, { date: addDays(today, -1), count: 1 }).then((r) => expect(r.status).toBe(404)); // started today
    const h = await a.get(`/habits/history?before=${addDays(today, 1)}`);
    expect(h.body.data.days[0]).toMatchObject({ date: today });
  });
});

describe("Dashboard", () => {
  it("summarises today's modules for the user only", async () => {
    const d = (await a.get(`/dashboard?date=${today}`)).body.data;
    expect(d.date).toBe(today);
    expect(d.salah).toMatchObject({ completed: 1, total: 5 });
    expect(d.dhikr).toMatchObject({ totalCount: 83, sessionCount: 2 });
    expect(d.adhkar.completed).toBe(1);
    expect(d.adhkar.total).toBeGreaterThan(10);
    expect(d.habits.total).toBe(7); // 6 starters + the restored custom habit (the other custom habit was deleted)
    const e = (await b.get(`/dashboard?date=${today}`)).body.data;
    expect(e.salah.completed).toBe(0);
    expect(e.dhikr.totalCount).toBe(0);
    expect(e.adhkar.completed).toBe(0);
  });
  it("uses the user's time zone when no date is sent", async () => {
    const tzUser = await newUser("Pacific/Kiritimati"); // UTC+14
    const d = (await tzUser.get("/dashboard")).body.data;
    expect(d.date).toBe(todayIn("Pacific/Kiritimati"));
  });
});
