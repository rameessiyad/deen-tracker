import { prisma } from "../../config/prisma.js";
import { syncContent } from "./content.sync.js";

await syncContent();
console.log("Built-in content synced.");
await prisma.$disconnect();
