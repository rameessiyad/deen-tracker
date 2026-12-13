import { Router } from "express";
import { validate } from "../../middleware/index.js";
import { userToday } from "../../utils/date.js";
import { ok } from "../../utils/response.js";
import * as s from "./adhkar.service.js";

export const adhkarRoutes = Router();

adhkarRoutes.get("/categories", async (req, res) => ok(res, await s.getCategories(req.userId!, s.dateQuery.parse(req.query).date)));
adhkarRoutes.get("/categories/:key/items", async (req, res) =>
  ok(res, await s.getItems(req.userId!, s.categoryParams.parse(req.params).key, s.dateQuery.parse(req.query).date)),
);
adhkarRoutes.put("/items/:itemId/completion", validate(s.completionBody), async (req, res) =>
  ok(res, await s.setCompletion(req.userId!, s.itemParams.parse(req.params).itemId, req.body.date, req.body.count)),
);
adhkarRoutes.get("/history", async (req, res) => {
  const q = s.historyQuery.parse(req.query);
  ok(res, await s.getHistory(req.userId!, q.before ?? (await userToday(req.userId!)), q.limit));
});
