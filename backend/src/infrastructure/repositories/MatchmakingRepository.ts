import { Match, MatchmakingQueue, QueueEntry, QueueType } from '../../domain/entities/MatchmakingQueue.js';
import { Player } from '../../domain/entities/Player.js';
import { MatchmakingRepository as IMatchmakingRepository } from '../../application/ports/MatchmakingRepository.js';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseConnection } from '../database/connection.js';
import { Alias } from '../../domain/value-objects/Alias.js';

export class MatchmakingRepositoryImpl implements IMatchmakingRepository {
  constructor() {
    this.initDatabase();
  }

  private async initDatabase(): Promise<void> {
    const db = await DatabaseConnection.getInstance();

    await db.exec(`
      CREATE TABLE IF NOT EXISTS matches (
        id TEXT PRIMARY KEY,
        queue_type TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS match_players (
        match_id TEXT NOT NULL,
        player_id INTEGER NOT NULL,
        PRIMARY KEY (match_id, player_id),
        FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS queue_entries (
        id TEXT PRIMARY KEY,
        player_id INTEGER NOT NULL,
        queue_type TEXT NOT NULL,
        skill INTEGER NOT NULL,
        joined_at TEXT NOT NULL,
        preferences TEXT,
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
      );
    `);
  }

  async createQueue(type: QueueType): Promise<MatchmakingQueue> {
    return new MatchmakingQueue(type);
  }

  async getQueue(type: QueueType): Promise<MatchmakingQueue | null> {
    const queue = new MatchmakingQueue(type);
    try {
      const db = await DatabaseConnection.getInstance();
      const entries = await db.all(
        'SELECT * FROM queue_entries WHERE queue_type = ? ORDER BY joined_at ASC',
        type
      );

      for (const entry of entries) {
        const playerRow = await db.get('SELECT * FROM players WHERE id = ?', entry.player_id);
        if (playerRow) {
          const player = new Player({
            id: playerRow.id,
            alias: new Alias(playerRow.alias),
            isTwoFactorEnabled: !!playerRow.is_two_factor_enabled,
            passwordHash: playerRow.password_hash,
            twoFactorSecret: playerRow.two_factor_secret
          });

          const queueEntry: QueueEntry = {
            id: entry.id,
            player,
            skill: entry.skill,
            joinedAt: new Date(entry.joined_at),
            type: type,
            preferences: entry.preferences ? JSON.parse(entry.preferences) : undefined
          };
          queue.addToQueue(queueEntry);
        }
      }
      return queue;
    } catch (error) {
      console.error(`Error loading queue entries for ${type}:`, error);
      return null;
    }
  }

  async addToQueue(queueType: QueueType, player: Player, skill: number, preferences?: Record<string, unknown>): Promise<QueueEntry> {
    const entry: QueueEntry = {
      id: player.id!.toString(),
      player,
      skill,
      joinedAt: new Date(),
      type: queueType,
      preferences
    };

    try {
      const db = await DatabaseConnection.getInstance();
      await db.run(
        `INSERT INTO queue_entries (id, player_id, queue_type, skill, joined_at, preferences)
         VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET
         skill=excluded.skill, joined_at=excluded.joined_at, preferences=excluded.preferences`,
        entry.id,
        player.id,
        queueType,
        skill,
        entry.joinedAt.toISOString(),
        preferences ? JSON.stringify(preferences) : null
      );
    } catch (error) {
      console.error('Error adding to queue in DB:', error);
      throw error;
    }

    return entry;
  }

  async removeFromQueue(queueType: QueueType, playerId: string): Promise<QueueEntry | undefined> {
    let entryToReturn: QueueEntry | undefined;
    try {
        const db = await DatabaseConnection.getInstance();
        const entryRow = await db.get(
            'SELECT * FROM queue_entries WHERE id = ? AND queue_type = ?',
            playerId,
            queueType
        );

        if (entryRow) {
            const playerRow = await db.get('SELECT * FROM players WHERE id = ?', entryRow.player_id);
            if (playerRow) {
                const player = new Player({
                    id: playerRow.id,
                    alias: new Alias(playerRow.alias),
                    isTwoFactorEnabled: !!playerRow.is_two_factor_enabled,
                    passwordHash: playerRow.password_hash,
                    twoFactorSecret: playerRow.two_factor_secret
                });
                entryToReturn = {
                    id: entryRow.id,
                    player,
                    skill: entryRow.skill,
                    joinedAt: new Date(entryRow.joined_at),
                    type: entryRow.queue_type as QueueType,
                    preferences: entryRow.preferences ? JSON.parse(entryRow.preferences) : undefined
                };
            }
        }

        if (entryToReturn) {
            await db.run(
              'DELETE FROM queue_entries WHERE id = ? AND queue_type = ?',
              playerId,
              queueType
            );
        }
    } catch (error) {
        console.error('Error removing from queue in DB:', error);
    }

    return entryToReturn;
  }

  async getPlayersInQueue(queueType: QueueType): Promise<QueueEntry[]> {
    const loadedEntries: QueueEntry[] = [];
    try {
      const db = await DatabaseConnection.getInstance();
      const entryRows = await db.all(
        'SELECT * FROM queue_entries WHERE queue_type = ? ORDER BY joined_at ASC',
        queueType
      );

      for (const entryRow of entryRows) {
        const playerRow = await db.get('SELECT * FROM players WHERE id = ?', entryRow.player_id);
        if (playerRow) {
          const player = new Player({
            id: playerRow.id,
            alias: new Alias(playerRow.alias),
            isTwoFactorEnabled: !!playerRow.is_two_factor_enabled,
            passwordHash: playerRow.password_hash,
            twoFactorSecret: playerRow.two_factor_secret
          });
          loadedEntries.push({
            id: entryRow.id,
            player,
            skill: entryRow.skill,
            joinedAt: new Date(entryRow.joined_at),
            type: entryRow.queue_type as QueueType,
            preferences: entryRow.preferences ? JSON.parse(entryRow.preferences) : undefined
          });
        }
      }
    } catch (error) {
      console.error(`Error loading players in queue ${queueType}:`, error);
    }
    return loadedEntries;
  }

  async isPlayerInAnyQueue(playerId: string): Promise<boolean> {
    try {
      const db = await DatabaseConnection.getInstance();
      const row = await db.get(
        'SELECT COUNT(*) as count FROM queue_entries WHERE player_id = ?',
        playerId
      );
      return row && row.count > 0;
    } catch (error) {
      console.error('Error checking if player is in any queue:', error);
      return false;
    }
  }

  async createMatch(players: Player[], queueType: QueueType): Promise<Match> {
    const matchId = uuidv4();
    const match = new Match(matchId, players, queueType);

    try {
      const db = await DatabaseConnection.getInstance();
      await db.run(
        'INSERT INTO matches (id, queue_type, created_at) VALUES (?, ?, ?)',
        match.id,
        match.queueType,
        match.createdAt.toISOString()
      );

      for (const player of players) {
        await db.run(
          'INSERT INTO match_players (match_id, player_id) VALUES (?, ?)',
          match.id,
          player.id
        );
      }
    } catch (error) {
      console.error('Error saving match to database:', error);
      throw error;
    }

    return match;
  }

  async getRecentMatches(limit: number): Promise<Match[]> {
    const matches: Match[] = [];
    try {
      const db = await DatabaseConnection.getInstance();
      const matchRows = await db.all(
        'SELECT * FROM matches ORDER BY created_at DESC LIMIT ?',
        limit
      );

      for (const matchRow of matchRows) {
        const playerRows = await db.all(
          `SELECT p.* FROM players p
           JOIN match_players mp ON p.id = mp.player_id
           WHERE mp.match_id = ?`,
          matchRow.id
        );

        const players = playerRows.map(playerRow => new Player({
          id: playerRow.id,
          alias: new Alias(playerRow.alias),
          isTwoFactorEnabled: !!playerRow.is_two_factor_enabled,
          passwordHash: playerRow.password_hash,
          twoFactorSecret: playerRow.two_factor_secret
        }));

        const match = new Match(
          matchRow.id,
          players,
          matchRow.queue_type as QueueType
        );
        match.createdAt = new Date(matchRow.created_at);
        matches.push(match);
      }
    } catch (error) {
      console.error('Error loading recent matches:', error);
    }
    return matches;
  }

  async getPlayerMatches(playerId: string, limit: number): Promise<Match[]> {
    const matches: Match[] = [];
    try {
      const db = await DatabaseConnection.getInstance();
      const matchRows = await db.all(
        `SELECT m.* FROM matches m
         JOIN match_players mp ON m.id = mp.match_id
         WHERE mp.player_id = ?
         ORDER BY m.created_at DESC LIMIT ?`,
        playerId,
        limit
      );

      for (const matchRow of matchRows) {
        const playerRows = await db.all(
          `SELECT p.* FROM players p
           JOIN match_players mp ON p.id = mp.player_id
           WHERE mp.match_id = ?`,
          matchRow.id
        );

        const players = playerRows.map(playerRow => new Player({
          id: playerRow.id,
          alias: new Alias(playerRow.alias),
          isTwoFactorEnabled: !!playerRow.is_two_factor_enabled,
          passwordHash: playerRow.password_hash,
          twoFactorSecret: playerRow.two_factor_secret
        }));

        const match = new Match(
          matchRow.id,
          players,
          matchRow.queue_type as QueueType
        );
        match.createdAt = new Date(matchRow.created_at);
        matches.push(match);
      }
    } catch (error) {
      console.error(`Error loading matches for player ${playerId}:`, error);
    }
    return matches;
  }
}
