/*
  Warnings:

  - Made the column `ownerId` on table `Novel` required. This step will fail if there are existing NULL values in that column.
  - Made the column `ownerId` on table `SandaiEntry` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Novel" ALTER COLUMN "ownerId" SET NOT NULL;

-- AlterTable
ALTER TABLE "SandaiEntry" ALTER COLUMN "ownerId" SET NOT NULL;
