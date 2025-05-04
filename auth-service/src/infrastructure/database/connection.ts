import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import { resolve, dirname } from 'path';
import fs from 'fs';
import { seedDatabase } from './seed-data.js';

export class DatabaseConnection {
  private static instance: Database | null = null;
  private static dbPath: string = process.env.DATABASE_PATH || './database/user-service.sqlite';

  public static async getInstance(): Promise<Database> {
    if (!DatabaseConnection.instance) {
      // Make sure the directory exists
      const dbDir = dirname(DatabaseConnection.dbPath);
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      // Open database connection
      DatabaseConnection.instance = await open({
        filename: DatabaseConnection.dbPath,
        driver: sqlite3.Database
      });

      // Initialize tables if they don't exist
      await DatabaseConnection.initTables();

      // Seed database with initial data
      await seedDatabase(DatabaseConnection.instance);
    }

    return DatabaseConnection.instance;
  }

  private static async initTables(): Promise<void> {
    const db = DatabaseConnection.instance;
    if (!db) return;

    // Create players table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        alias TEXT UNIQUE NOT NULL,
        is_two_factor_enabled INTEGER DEFAULT 0,
        two_factor_secret TEXT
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
