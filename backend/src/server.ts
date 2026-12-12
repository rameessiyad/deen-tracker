import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";

const server = app.listen(env.PORT, "0.0.0.0", () => console.log(`API listening on :${env.PORT} (${env.NODE_ENV})`));

const shutdown = () => server.close(async () => { await prisma.$disconnect(); process.exit(0); });
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
