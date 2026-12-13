import { Router } from "express";
import { z } from "zod";
import { dateKeySchema, userToday } from "../../utils/date.js";
import { ok } from "../../utils/response.js";
import { getSummary as adhkarSummary } from "../adhkar/adhkar.service.js";
import { dailyTotal } from "../dhikr/dhikr.service.js";
import { getDay as habitsDay } from "../habits/habits.service.js";
import { getDay as salahDay } from "../salah/salah.service.js";

export const dashboardRoutes = Router();

/** One round trip for the home screen. `date` is the client's local day; without it the user's saved time zone decides. */
dashboardRoutes.get("/", async (req, res) => {
  const userId = req.userId!;
  const date = z.object({ date: dateKeySchema.optional() }).parse(req.query).date ?? (await userToday(userId));
  const [salah, dhikr, adhkar, habits] = await Promise.all([salahDay(userId, date), dailyTotal(userId, date), adhkarSummary(userId, date), habitsDay(userId, date)]);
  ok(res, {
    date,
    salah: { prayers: salah.prayers, completed: salah.completed, total: salah.total, percent: salah.percent },
    dhikr: { totalCount: dhikr.totalCount, sessionCount: dhikr.sessionCount },
    adhkar,
    habits: { completed: habits.completed, total: habits.total, percent: habits.percent },
  });
});
