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

      await DatabaseConnection.instance.exec('PRAGMA foreign_keys = ON;');

      await DatabaseConnection.initDb();
    }
    return DatabaseConnection.instance;
  }

  private static async initDb(): Promise<void> {
    try {
      const db = DatabaseConnection.instance!;

      // Players table
      await db.exec(`
        CREATE TABLE IF NOT EXISTS players (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          alias TEXT UNIQUE NOT NULL,
          password_hash TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          is_two_factor_enabled INTEGER DEFAULT 0 CHECK (is_two_factor_enabled IN (0,1)),
          two_factor_secret TEXT
        );
      `);

      // Games table
      await db.exec(`
        CREATE TABLE IF NOT EXISTS games (
          id TEXT PRIMARY KEY,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('waiting', 'playing', 'finished')),
          type TEXT NOT NULL CHECK (type IN ('standard', 'tournament')),
          winner_id INTEGER,
          match_id TEXT,
          metadata TEXT,
          FOREIGN KEY (winner_id) REFERENCES players(id)
        );
      `);

      // Game players junction table
      await db.exec(`
        CREATE TABLE IF NOT EXISTS game_players (
          game_id TEXT NOT NULL,
          player_id INTEGER NOT NULL,
          score INTEGER DEFAULT 0 CHECK (score >= 0),
          PRIMARY KEY (game_id, player_id),
          FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
          FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
        );
      `);

      // Game states table
      await db.exec(`
        CREATE TABLE IF NOT EXISTS game_states (
          game_id TEXT PRIMARY KEY,
          players TEXT NOT NULL,
          ball TEXT NOT NULL,
          last_update TEXT NOT NULL,
          FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
        );
      `);

      // Tournament tables
      await db.exec(`
        CREATE TABLE IF NOT EXISTS tournaments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('registration', 'ongoing', 'completed')),
          current_round INTEGER DEFAULT 1 CHECK (current_round > 0),
          winner_id INTEGER,
          FOREIGN KEY (winner_id) REFERENCES players(id)
        );
      `);

      await db.exec(`
        CREATE TABLE IF NOT EXISTS tournament_players (
          tournament_id INTEGER NOT NULL,
          player_id INTEGER NOT NULL,
          PRIMARY KEY (tournament_id, player_id),
          FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
          FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
        );
      `);

      await db.exec(`
        CREATE TABLE IF NOT EXISTS tournament_matches (
          id TEXT NOT NULL,
          tournament_id INTEGER NOT NULL,
          game_id TEXT,
          round INTEGER NOT NULL CHECK (round > 0),
          player1_id INTEGER,
          player2_id INTEGER,
          winner_id INTEGER,
          next_match_id TEXT,
          status TEXT NOT NULL CHECK (status IN ('pending', 'ready', 'in_progress', 'completed')),
          PRIMARY KEY (id, tournament_id),
          FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
          FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE SET NULL,
          FOREIGN KEY (player1_id) REFERENCES players(id),
          FOREIGN KEY (player2_id) REFERENCES players(id),
          FOREIGN KEY (winner_id) REFERENCES players(id)
        );
      `);

      // Seed the database with initial data if needed
      await seedDatabase(db);

      console.log("Database initialized successfully");
    } catch (error) {
      console.error("Error initializing database:", error);
      throw error;
    }
  }

  public static async closeConnection(): Promise<void> {
    if (DatabaseConnection.instance) {
      await DatabaseConnection.instance.close();
      DatabaseConnection.instance = null;
    }
  }
}
