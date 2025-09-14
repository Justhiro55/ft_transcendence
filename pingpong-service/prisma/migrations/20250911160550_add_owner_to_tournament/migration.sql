/*
  Warnings:

  - You are about to drop the column `alias_user_id` on the `players` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tournaments" ADD COLUMN "owner_id" INTEGER;
