import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7: connection URLs live here, not in schema.prisma.
// Migrations use the direct (non-pooled) Neon URL; runtime uses DATABASE_URL via the pg adapter.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "" },
});
