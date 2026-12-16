import { Router } from "express";
import { userToday } from "../../utils/date.js";
import { ok } from "../../utils/response.js";
import { getOverview, statsQuery } from "./stats.service.js";

export const statsRoutes = Router();

/** `date` is the client's local day; without it the user's saved time zone decides. */
statsRoutes.get("/", async (req, res) => {
  const q = statsQuery.parse(req.query);
  ok(res, await getOverview(req.userId!, q.date ?? (await userToday(req.userId!)), q.days));
});
