import { Router } from "express";
import { validate } from "../../middleware/index.js";
import { userToday } from "../../utils/date.js";
import { ok } from "../../utils/response.js";
import * as s from "./habits.service.js";

export const habitRoutes = Router();

habitRoutes.get("/", async (req, res) => ok(res, await s.getDay(req.userId!, s.dayQuery.parse(req.query).date ?? (await userToday(req.userId!)))));
habitRoutes.post("/", validate(s.createHabitBody), async (req, res) => ok(res, await s.createHabit(req.userId!, req.body), 201));

// Static paths before "/:id".
habitRoutes.get("/archived", async (req, res) => ok(res, await s.listArchived(req.userId!)));
habitRoutes.get("/history", async (req, res) => {
  const q = s.historyQuery.parse(req.query);
  ok(res, await s.getHistory(req.userId!, q.before ?? (await userToday(req.userId!)), q.limit));
});

const id = (req: { params: unknown }) => s.idParams.parse(req.params).id;
habitRoutes.get("/:id", async (req, res) => ok(res, await s.getHabit(req.userId!, id(req))));
habitRoutes.patch("/:id", validate(s.updateHabitBody), async (req, res) => ok(res, await s.updateHabit(req.userId!, id(req), req.body)));
habitRoutes.delete("/:id", async (req, res) => ok(res, await s.deleteHabit(req.userId!, id(req))));
habitRoutes.post("/:id/archive", async (req, res) => ok(res, await s.archiveHabit(req.userId!, id(req))));
habitRoutes.post("/:id/restore", async (req, res) => ok(res, await s.restoreHabit(req.userId!, id(req))));
habitRoutes.put("/:id/progress", validate(s.progressBody), async (req, res) => ok(res, await s.saveProgress(req.userId!, id(req), req.body)));
