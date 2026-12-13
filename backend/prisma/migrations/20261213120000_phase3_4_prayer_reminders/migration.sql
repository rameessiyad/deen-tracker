-- CreateEnum
CREATE TYPE "LocationMode" AS ENUM ('AUTO', 'MANUAL');

-- CreateEnum
CREATE TYPE "CalcMethod" AS ENUM ('MUSLIM_WORLD_LEAGUE', 'EGYPTIAN', 'KARACHI', 'UMM_AL_QURA', 'DUBAI', 'MOONSIGHTING_COMMITTEE', 'NORTH_AMERICA', 'KUWAIT', 'QATAR', 'SINGAPORE', 'TURKEY', 'TEHRAN');

-- CreateEnum
CREATE TYPE "Madhab" AS ENUM ('SHAFI', 'HANAFI');

-- CreateEnum
CREATE TYPE "NotificationSound" AS ENUM ('DEFAULT', 'SILENT');

-- CreateEnum
CREATE TYPE "ReminderType" AS ENUM ('DHIKR', 'ADHKAR', 'HABIT', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ReminderRecurrence" AS ENUM ('DAILY', 'WEEKLY', 'DAYS');

-- CreateTable
CREATE TABLE "UserLocation" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "mode" "LocationMode" NOT NULL,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,
    "city" TEXT,
    "region" TEXT,
    "country" TEXT,
    "countryCode" TEXT,
    "timezone" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrayerSettings" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "method" "CalcMethod" NOT NULL DEFAULT 'MUSLIM_WORLD_LEAGUE',
    "madhab" "Madhab" NOT NULL DEFAULT 'SHAFI',
    "fajrAngle" DOUBLE PRECISION,
    "ishaAngle" DOUBLE PRECISION,
    "ishaInterval" INTEGER,
    "adjFajr" INTEGER NOT NULL DEFAULT 0,
    "adjSunrise" INTEGER NOT NULL DEFAULT 0,
    "adjDhuhr" INTEGER NOT NULL DEFAULT 0,
    "adjAsr" INTEGER NOT NULL DEFAULT 0,
    "adjMaghrib" INTEGER NOT NULL DEFAULT 0,
    "adjIsha" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrayerSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrayerNotificationSetting" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "prayer" "Prayer" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "atPrayerTime" BOOLEAN NOT NULL DEFAULT true,
    "minutesBefore" INTEGER,
    "sound" "NotificationSound" NOT NULL DEFAULT 'DEFAULT',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrayerNotificationSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomReminder" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "ReminderType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "timeOfDay" TEXT NOT NULL,
    "recurrence" "ReminderRecurrence" NOT NULL DEFAULT 'DAILY',
    "weekdays" INTEGER[],
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "dhikrId" UUID,
    "habitId" UUID,
    "adhkarCategory" TEXT,
    "targetCount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomReminder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserLocation_userId_key" ON "UserLocation"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PrayerSettings_userId_key" ON "PrayerSettings"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PrayerNotificationSetting_userId_prayer_key" ON "PrayerNotificationSetting"("userId", "prayer");

-- CreateIndex
CREATE INDEX "CustomReminder_userId_enabled_idx" ON "CustomReminder"("userId", "enabled");

-- AddForeignKey
ALTER TABLE "UserLocation" ADD CONSTRAINT "UserLocation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrayerSettings" ADD CONSTRAINT "PrayerSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrayerNotificationSetting" ADD CONSTRAINT "PrayerNotificationSetting_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomReminder" ADD CONSTRAINT "CustomReminder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomReminder" ADD CONSTRAINT "CustomReminder_dhikrId_fkey" FOREIGN KEY ("dhikrId") REFERENCES "Dhikr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomReminder" ADD CONSTRAINT "CustomReminder_habitId_fkey" FOREIGN KEY ("habitId") REFERENCES "DailyHabit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
