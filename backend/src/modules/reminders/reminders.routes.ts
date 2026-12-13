import { Router } from "express";
import { validate } from "../../middleware/index.js";
import { ok } from "../../utils/response.js";
import * as s from "./reminders.service.js";

export const reminderRoutes = Router();
const id = (req: { params: unknown }) => s.idParams.parse(req.params).id;
reminderRoutes.get("/", async (req, res) => ok(res, await s.listReminders(req.userId!)));
reminderRoutes.post("/", validate(s.createBody), async (req, res) => ok(res, await s.createReminder(req.userId!, req.body), 201));
reminderRoutes.patch("/:id", validate(s.updateBody), async (req, res) => ok(res, await s.updateReminder(req.userId!, id(req), req.body)));
reminderRoutes.delete("/:id", async (req, res) => ok(res, await s.deleteReminder(req.userId!, id(req))));
