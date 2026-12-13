import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { syncContent } from "./modules/content/content.sync.js";

const server = app.listen(env.PORT, "0.0.0.0", () => console.log(`API listening on :${env.PORT} (${env.NODE_ENV})`));

// Make sure the built-in dhikr/adhkar exist (idempotent upsert; never touches user data).
syncContent().catch((e: unknown) => console.error("Content sync failed:", e instanceof Error ? e.message : "unknown"));

const shutdown = () => server.close(async () => { await prisma.$disconnect(); process.exit(0); });
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
