import { Router } from "express";
import { validate } from "../../middleware/index.js";
import { addDays, userToday } from "../../utils/date.js";
import { ok } from "../../utils/response.js";
import * as s from "./dhikr.service.js";

export const dhikrRoutes = Router();

dhikrRoutes.get("/", async (req, res) => ok(res, await s.listDhikr(req.userId!)));
dhikrRoutes.post("/", validate(s.createDhikrBody), async (req, res) => ok(res, await s.createDhikr(req.userId!, req.body), 201));

// Static paths must be declared before "/:id".
dhikrRoutes.post("/sessions", validate(s.saveSessionBody), async (req, res) => ok(res, await s.saveSession(req.userId!, req.body), 201));
dhikrRoutes.get("/sessions", async (req, res) => ok(res, await s.listSessions(req.userId!, s.sessionsQuery.parse(req.query))));
dhikrRoutes.get("/daily", async (req, res) => {
  const q = s.dailyQuery.parse(req.query);
  ok(res, await s.dailyTotals(req.userId!, q.before ?? addDays(await userToday(req.userId!), 1), q.limit)); // newest first, today included
});
dhikrRoutes.get("/total", async (req, res) => ok(res, await s.dailyTotal(req.userId!, s.totalQuery.parse(req.query).date)));

dhikrRoutes.patch("/:id", validate(s.updateDhikrBody), async (req, res) =>
  ok(res, await s.updateDhikr(req.userId!, s.idParams.parse(req.params).id, req.body)),
);
dhikrRoutes.delete("/:id", async (req, res) => ok(res, await s.deleteDhikr(req.userId!, s.idParams.parse(req.params).id)));
