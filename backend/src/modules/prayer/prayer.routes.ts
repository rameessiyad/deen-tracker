import { Router } from "express";
import { validate } from "../../middleware/index.js";
import { ok } from "../../utils/response.js";
import * as s from "./prayer.service.js";

export const prayerRoutes = Router();
prayerRoutes.get("/settings", async (req, res) => ok(res, await s.getSettings(req.userId!)));
prayerRoutes.patch("/settings", validate(s.updateSettingsBody), async (req, res) => ok(res, await s.updateSettings(req.userId!, req.body)));
prayerRoutes.get("/times", async (req, res) => ok(res, await s.getTimes(req.userId!, s.timesQuery.parse(req.query).date)));
prayerRoutes.get("/times/range", async (req, res) => {
  const q = s.rangeQuery.parse(req.query);
  ok(res, await s.getRange(req.userId!, q.from, q.days));
});
