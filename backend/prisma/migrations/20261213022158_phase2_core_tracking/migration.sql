-- CreateEnum
CREATE TYPE "Prayer" AS ENUM ('FAJR', 'DHUHR', 'ASR', 'MAGHRIB', 'ISHA');

-- CreateEnum
CREATE TYPE "SalahStatus" AS ENUM ('COMPLETED', 'MISSED');

-- CreateEnum
CREATE TYPE "HabitCategory" AS ENUM ('DHIKR', 'DUA', 'KNOWLEDGE', 'CHARITY', 'SUNNAH', 'OTHER');

-- CreateEnum
CREATE TYPE "HabitTrackingType" AS ENUM ('SIMPLE', 'COUNT');

-- AlterTable
ALTER TABLE "UserSettings" ADD COLUMN     "habitsSeededAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "SalahRecord" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "prayer" "Prayer" NOT NULL,
    "status" "SalahStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalahRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dhikr" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "slug" TEXT,
    "isBuiltIn" BOOLEAN NOT NULL DEFAULT false,
    "arabic" TEXT,
    "transliteration" TEXT NOT NULL,
    "translation" TEXT,
    "category" TEXT NOT NULL DEFAULT 'custom',
    "targetCount" INTEGER,
    "source" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dhikr_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DhikrSession" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "dhikrId" UUID,
    "clientId" UUID,
    "transliteration" TEXT NOT NULL,
    "arabic" TEXT,
    "count" INTEGER NOT NULL,
    "targetCount" INTEGER,
    "date" DATE NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DhikrSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdhkarCategory" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AdhkarCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdhkarItem" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "categoryId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "arabic" TEXT NOT NULL,
    "transliteration" TEXT,
    "translation" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "repetitions" INTEGER NOT NULL DEFAULT 1,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "AdhkarItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdhkarCompletion" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "count" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdhkarCompletion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyHabit" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" "HabitCategory" NOT NULL DEFAULT 'OTHER',
    "trackingType" "HabitTrackingType" NOT NULL DEFAULT 'SIMPLE',
    "targetCount" INTEGER,
    "templateKey" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "startDate" DATE NOT NULL,
    "archivedOn" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyHabit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HabitRecord" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "habitId" UUID,
    "habitName" TEXT NOT NULL,
    "trackingType" "HabitTrackingType" NOT NULL,
    "date" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "targetCount" INTEGER,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HabitRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SalahRecord_userId_date_idx" ON "SalahRecord"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "SalahRecord_userId_date_prayer_key" ON "SalahRecord"("userId", "date", "prayer");

-- CreateIndex
CREATE UNIQUE INDEX "Dhikr_slug_key" ON "Dhikr"("slug");

-- CreateIndex
CREATE INDEX "Dhikr_userId_idx" ON "Dhikr"("userId");

-- CreateIndex
CREATE INDEX "DhikrSession_userId_date_idx" ON "DhikrSession"("userId", "date");

-- CreateIndex
CREATE INDEX "DhikrSession_userId_completedAt_idx" ON "DhikrSession"("userId", "completedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DhikrSession_userId_clientId_key" ON "DhikrSession"("userId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "AdhkarCategory_key_key" ON "AdhkarCategory"("key");

-- CreateIndex
CREATE UNIQUE INDEX "AdhkarItem_slug_key" ON "AdhkarItem"("slug");

-- CreateIndex
CREATE INDEX "AdhkarItem_categoryId_sortOrder_idx" ON "AdhkarItem"("categoryId", "sortOrder");

-- CreateIndex
CREATE INDEX "AdhkarCompletion_userId_date_idx" ON "AdhkarCompletion"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "AdhkarCompletion_userId_itemId_date_key" ON "AdhkarCompletion"("userId", "itemId", "date");

-- CreateIndex
CREATE INDEX "DailyHabit_userId_archivedOn_idx" ON "DailyHabit"("userId", "archivedOn");

-- CreateIndex
CREATE INDEX "HabitRecord_userId_date_idx" ON "HabitRecord"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "HabitRecord_userId_habitId_date_key" ON "HabitRecord"("userId", "habitId", "date");

-- AddForeignKey
ALTER TABLE "SalahRecord" ADD CONSTRAINT "SalahRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dhikr" ADD CONSTRAINT "Dhikr_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DhikrSession" ADD CONSTRAINT "DhikrSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DhikrSession" ADD CONSTRAINT "DhikrSession_dhikrId_fkey" FOREIGN KEY ("dhikrId") REFERENCES "Dhikr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdhkarItem" ADD CONSTRAINT "AdhkarItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "AdhkarCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdhkarCompletion" ADD CONSTRAINT "AdhkarCompletion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdhkarCompletion" ADD CONSTRAINT "AdhkarCompletion_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "AdhkarItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyHabit" ADD CONSTRAINT "DailyHabit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HabitRecord" ADD CONSTRAINT "HabitRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HabitRecord" ADD CONSTRAINT "HabitRecord_habitId_fkey" FOREIGN KEY ("habitId") REFERENCES "DailyHabit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
