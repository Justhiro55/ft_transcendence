import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import { resolve, dirname } from 'path';
import fs from 'fs';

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
