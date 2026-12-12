import { Router } from "express";
import { validate } from "../../middleware/index.js";
import { ok } from "../../utils/response.js";
import { getSettings, updateSettings, updateSettingsSchema } from "./settings.service.js";

export const settingsRoutes = Router();
settingsRoutes.get("/", async (req, res) => ok(res, await getSettings(req.userId!)));
settingsRoutes.patch("/", validate(updateSettingsSchema), async (req, res) => ok(res, await updateSettings(req.userId!, req.body)));
