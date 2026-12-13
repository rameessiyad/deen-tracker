import { Router } from "express";
import { validate } from "../../middleware/index.js";
import { userToday } from "../../utils/date.js";
import { ok } from "../../utils/response.js";
import * as s from "./salah.service.js";

export const salahRoutes = Router();

salahRoutes.get("/day", async (req, res) => ok(res, await s.getDay(req.userId!, s.dateQuery.parse(req.query).date)));
salahRoutes.get("/stats", async (req, res) => {
  const date = s.dateQuery.partial().parse(req.query).date ?? (await userToday(req.userId!));
  ok(res, await s.getStats(req.userId!, date));
});
salahRoutes.get("/history", async (req, res) => {
  const q = s.historyQuery.parse(req.query);
  ok(res, await s.getHistory(req.userId!, q.before ?? (await userToday(req.userId!)), q.limit));
});
salahRoutes.put("/:date/:prayer", validate(s.setStatusBody), async (req, res) => {
  const p = s.prayerParams.parse(req.params);
  ok(res, await s.setStatus(req.userId!, p.date, p.prayer, req.body.status));
});
