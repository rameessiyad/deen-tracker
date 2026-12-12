import { prisma } from "./prisma.js";

try {
  const rows = await prisma.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;
  const users = await prisma.user.count();
  console.log(`Neon connection OK (select=${rows[0]?.ok}, users=${users})`);
} catch (err) {
  console.error("Neon connection FAILED:", err instanceof Error ? err.message : "unknown error");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
