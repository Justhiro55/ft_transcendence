import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import { resolve, dirname } from 'path';
import fs from 'fs';
import { seedDatabase } from './seed-data.js';

export class DatabaseConnection {
  private static instance: Database | null = null;
  private static dbPath: string = process.env.DATABASE_PATH || './database/db.sqlite';

  public static async getInstance(): Promise<Database> {
    if (!DatabaseConnection.instance) {
      const dbDir = dirname(DatabaseConnection.dbPath);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      const dbFilePath = resolve(DatabaseConnection.dbPath);
      DatabaseConnection.instance = await open({
        filename: dbFilePath,
        driver: sqlite3.Database
      });

      await DatabaseConnection.initTables();
      await seedDatabase(DatabaseConnection.instance);
    }

    return DatabaseConnection.instance;
  }

  private static async initTables(): Promise<void> {
    const db = DatabaseConnection.instance;
    if (!db) return;

    await db.exec(`
      CREATE TABLE IF NOT EXISTS players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        alias TEXT UNIQUE NOT NULL,
        password_hash TEXT,
        is_two_factor_enabled INTEGER DEFAULT 0,
        two_factor_secret TEXT
      );

      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        status TEXT NOT NULL,
        winner_id TEXT,
        metadata TEXT,
        FOREIGN KEY (winner_id) REFERENCES players(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS game_players (
        game_id TEXT NOT NULL,
        player_id INTEGER NOT NULL,
        PRIMARY KEY (game_id, player_id),
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS game_states (
          game_id TEXT PRIMARY KEY,
          players TEXT NOT NULL,
          ball TEXT NOT NULL,
          last_update TEXT NOT NULL,
          FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
      );
    `);

    await db.exec(`
      CREATE TABLE IF NOT EXISTS tournaments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        status TEXT NOT NULL,
        current_round INTEGER NOT NULL,
        winner_id TEXT,
        FOREIGN KEY (winner_id) REFERENCES players(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS tournament_players (
        tournament_id TEXT NOT NULL,
        player_id INTEGER NOT NULL,
        PRIMARY KEY (tournament_id, player_id),
        FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tournament_matches (
        id TEXT PRIMARY KEY,
        tournament_id TEXT NOT NULL,
        game_id TEXT,
        round INTEGER NOT NULL,
        winner_id TEXT,
        next_match_id TEXT,
        FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE SET NULL,
        FOREIGN KEY (winner_id) REFERENCES players(id) ON DELETE SET NULL,
        FOREIGN KEY (next_match_id) REFERENCES tournament_matches(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS tournament_match_players (
        match_id TEXT NOT NULL,
        player_id INTEGER NOT NULL,
        PRIMARY KEY (match_id, player_id),
        FOREIGN KEY (match_id) REFERENCES tournament_matches(id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
      );
    `);
  }

  public static async closeConnection(): Promise<void> {
    if (DatabaseConnection.instance) {
      await DatabaseConnection.instance.close();
      DatabaseConnection.instance = null;
    }
  }
}
