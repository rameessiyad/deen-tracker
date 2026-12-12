import { Router } from "express";
import { authRoutes } from "../modules/auth/auth.routes.js";
import { userRoutes } from "../modules/users/users.routes.js";

export const apiRouter = Router();
apiRouter.get("/health", (_req, res) => res.json({ success: true, data: { status: "ok" } }));
apiRouter.use("/auth", authRoutes);
apiRouter.use("/users", userRoutes);
