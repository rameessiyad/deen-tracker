import { Router } from "express";
import { requireAuth } from "../middleware/index.js";
import { authRoutes } from "../modules/auth/auth.routes.js";
import { adhkarRoutes } from "../modules/adhkar/adhkar.routes.js";
import { dashboardRoutes } from "../modules/dashboard/dashboard.routes.js";
import { dhikrRoutes } from "../modules/dhikr/dhikr.routes.js";
import { habitRoutes } from "../modules/habits/habits.routes.js";
import { locationRoutes } from "../modules/location/location.routes.js";
import { notificationRoutes } from "../modules/notifications/notifications.routes.js";
import { prayerRoutes } from "../modules/prayer/prayer.routes.js";
import { reminderRoutes } from "../modules/reminders/reminders.routes.js";
import { salahRoutes } from "../modules/salah/salah.routes.js";
import { statsRoutes } from "../modules/stats/stats.routes.js";
import { userRoutes } from "../modules/users/users.routes.js";

export const apiRouter = Router();
apiRouter.get("/health", (_req, res) => res.json({ success: true, data: { status: "ok" } }));
apiRouter.use("/auth", authRoutes);
apiRouter.use("/users", userRoutes);

// Phase 2 tracking modules: private, always scoped to the user in the access token.
apiRouter.use("/salah", requireAuth, salahRoutes);
apiRouter.use("/dhikr", requireAuth, dhikrRoutes);
apiRouter.use("/adhkar", requireAuth, adhkarRoutes);
apiRouter.use("/habits", requireAuth, habitRoutes);
apiRouter.use("/dashboard", requireAuth, dashboardRoutes);
apiRouter.use("/stats", requireAuth, statsRoutes);

// Phase 3 + 4: location, prayer times, notification preferences and reminders.
apiRouter.use("/location", requireAuth, locationRoutes);
apiRouter.use("/prayer", requireAuth, prayerRoutes);
apiRouter.use("/notifications", requireAuth, notificationRoutes);
apiRouter.use("/reminders", requireAuth, reminderRoutes);
