import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client.js";

const url = process.env.DATABASE_URL || "file:./dev.db";
const adapter = new PrismaBetterSqlite3({ url });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.plan.count();
  if (existing > 0) {
    console.log("Plans already exist, skipping seed.");
    return;
  }

  await prisma.plan.createMany({
    data: [
      { name: "Monthly", priceUsd: 9.99, durationDays: 30 },
      { name: "3 Months", priceUsd: 24.99, durationDays: 90 },
      { name: "Yearly", priceUsd: 79.99, durationDays: 365 },
    ],
  });

  console.log("Seed completed: 3 plans created.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
