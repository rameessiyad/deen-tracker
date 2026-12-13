import { Router } from "express";
import { validate } from "../../middleware/index.js";
import { ok } from "../../utils/response.js";
import * as s from "./notifications.service.js";

export const notificationRoutes = Router();
notificationRoutes.get("/prayers", async (req, res) => ok(res, await s.listPrayerSettings(req.userId!)));
notificationRoutes.put("/prayers/:prayer", validate(s.updatePrayerBody), async (req, res) =>
  ok(res, await s.updatePrayerSetting(req.userId!, s.prayerParams.parse(req.params).prayer, req.body)),
);
