/*
  Warnings:

  - You are about to drop the column `alias_user_id` on the `players` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tournaments" ADD COLUMN "owner_id" INTEGER;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_players" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "alias" TEXT NOT NULL,
    "tournament_id" INTEGER NOT NULL,
    "user_id" INTEGER,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "players_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "tournaments" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_players" ("alias", "created_at", "id", "tournament_id", "updated_at", "user_id") SELECT "alias", "created_at", "id", "tournament_id", "updated_at", "user_id" FROM "players";
DROP TABLE "players";
ALTER TABLE "new_players" RENAME TO "players";
CREATE UNIQUE INDEX "players_alias_tournament_id_key" ON "players"("alias", "tournament_id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
