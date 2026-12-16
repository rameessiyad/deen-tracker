-- Additive only: no existing data is changed except the madhabSetAt backfill below.
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');
CREATE TYPE "SalahPlace" AS ENUM ('MASJID', 'HOME');
CREATE TYPE "SalahManner" AS ENUM ('JAMAAH', 'SOLO');

ALTER TABLE "User" ADD COLUMN "gender" "Gender";
ALTER TABLE "PrayerSettings" ADD COLUMN "madhabSetAt" TIMESTAMP(3);
ALTER TABLE "SalahRecord" ADD COLUMN "place" "SalahPlace", ADD COLUMN "manner" "SalahManner";

-- A non-default madhab can only have been chosen by the user, so keep it as their saved preference.
-- Users still on the default (Shafi'i) are asked once, with their current value pre-selected; nothing is overwritten.
UPDATE "PrayerSettings" SET "madhabSetAt" = "updatedAt" WHERE "madhab" = 'HANAFI';
