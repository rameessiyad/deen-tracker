import { Router } from "express";
import { authLimiter, validate } from "../../middleware/index.js";
import * as c from "./auth.controller.js";
import * as v from "./auth.validation.js";

export const authRoutes = Router();
authRoutes.use(authLimiter);

authRoutes.post("/register", validate(v.registerSchema), c.register);
authRoutes.post("/login", validate(v.loginSchema), c.login);
authRoutes.post("/google", validate(v.googleSchema), c.google);
authRoutes.post("/refresh", validate(v.refreshSchema), c.refresh);
authRoutes.post("/logout", validate(v.refreshSchema), c.logout);
authRoutes.post("/forgot-password", validate(v.forgotPasswordSchema), c.forgotPassword);
authRoutes.post("/reset-password", validate(v.resetPasswordSchema), c.resetPassword);
