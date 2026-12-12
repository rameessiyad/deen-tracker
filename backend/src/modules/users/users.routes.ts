import { Router } from "express";
import { requireAuth, validate } from "../../middleware/index.js";
import { ok } from "../../utils/response.js";
import { settingsRoutes } from "../settings/settings.routes.js";
import { getMe, updateMe, updateProfileSchema } from "./users.service.js";

export const userRoutes = Router();
userRoutes.use(requireAuth);

// The user id always comes from the verified token, never from the request, so users only reach their own data.
userRoutes.get("/me", async (req, res) => ok(res, await getMe(req.userId!)));
userRoutes.patch("/me", validate(updateProfileSchema), async (req, res) => ok(res, await updateMe(req.userId!, req.body)));
userRoutes.use("/settings", settingsRoutes);
