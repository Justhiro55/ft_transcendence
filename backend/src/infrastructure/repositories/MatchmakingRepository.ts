import { Match, MatchmakingQueue, QueueEntry, QueueType } from '../../domain/entities/MatchmakingQueue.js';
import { Player } from '../../domain/entities/Player.js';
import { MatchmakingRepository as IMatchmakingRepository } from '../../application/ports/MatchmakingRepository.js';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseConnection } from '../database/connection.js';
import { Alias } from '../../domain/value-objects/Alias.js';

export class MatchmakingRepositoryImpl implements IMatchmakingRepository {
  private queues: Map<QueueType, MatchmakingQueue> = new Map();
  private matches: Match[] = [];

  constructor() {
    // 데이터베이스 초기화 확인
    this.initDatabase();
  }

  private async initDatabase(): Promise<void> {
    const db = await DatabaseConnection.getInstance();

    // 매치메이킹 관련 테이블 생성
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

    // 저장된 매치 데이터 로드
    await this.loadStoredMatches();
  }

  private async loadStoredMatches(): Promise<void> {
    try {
      const db = await DatabaseConnection.getInstance();
      const matchRows = await db.all('SELECT * FROM matches ORDER BY created_at DESC LIMIT 100');

      for (const matchRow of matchRows) {
        const playerRows = await db.all(
          'SELECT p.* FROM players p JOIN match_players mp ON p.id = mp.player_id WHERE mp.match_id = ?',
          matchRow.id
        );

        const players = playerRows.map(p => new Player({
          id: p.id,
          alias: new Alias(p.alias),
          isTwoFactorEnabled: !!p.is_two_factor_enabled,
          passwordHash: p.password_hash,
          twoFactorSecret: p.two_factor_secret
        }));

        const match = new Match(
          matchRow.id,
          players,
          matchRow.queue_type as QueueType
        );
        match.createdAt = new Date(matchRow.created_at);

        this.matches.push(match);
      }

      console.log(`Loaded ${this.matches.length} matches from database`);
    } catch (error) {
      console.error('Error loading stored matches:', error);
    }
  }

  async createQueue(type: QueueType): Promise<MatchmakingQueue> {
    const queue = new MatchmakingQueue(type);
    this.queues.set(type, queue);

    // 저장된 큐 엔트리 불러오기
    try {
      const db = await DatabaseConnection.getInstance();
      const entries = await db.all(
        'SELECT * FROM queue_entries WHERE queue_type = ?',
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

      console.log(`Loaded ${queue.getEntryCount()} entries for queue ${type}`);
    } catch (error) {
      console.error(`Error loading queue entries for ${type}:`, error);
    }

    return queue;
  }

  async getQueue(type: QueueType): Promise<MatchmakingQueue | null> {
    return this.queues.get(type) || null;
  }

  async addToQueue(queueType: QueueType, player: Player, skill: number, preferences?: Record<string, unknown>): Promise<QueueEntry> {
    const queue = await this.getQueue(queueType);
    if (!queue) {
      throw new Error(`Queue ${queueType} not found`);
    }

    const entry: QueueEntry = {
      id: player.id!.toString(),
      player,
      skill,
      joinedAt: new Date(),
      type: queueType,
      preferences
    };

    // 데이터베이스에 큐 엔트리 저장
    try {
      const db = await DatabaseConnection.getInstance();
      await db.run(
        `INSERT INTO queue_entries (id, player_id, queue_type, skill, joined_at, preferences)
         VALUES (?, ?, ?, ?, ?, ?)`,
        entry.id,
        player.id,
        queueType,
        skill,
        entry.joinedAt.toISOString(),
        preferences ? JSON.stringify(preferences) : null
      );
    } catch (error) {
      console.error('Error adding to queue:', error);
    }

    queue.addToQueue(entry);
    return entry;
  }

  async removeFromQueue(queueType: QueueType, playerId: string): Promise<QueueEntry | undefined> {
    const queue = await this.getQueue(queueType);
    if (!queue) {
      throw new Error(`Queue ${queueType} not found`);
    }

    const entry = queue.removeFromQueue(playerId);

    // 데이터베이스에서 엔트리 삭제
    if (entry) {
      try {
        const db = await DatabaseConnection.getInstance();
        await db.run(
          'DELETE FROM queue_entries WHERE id = ? AND queue_type = ?',
          playerId,
          queueType
        );
      } catch (error) {
        console.error('Error removing from queue:', error);
      }
    }

    return entry;
  }

  async getPlayersInQueue(queueType: QueueType): Promise<QueueEntry[]> {
    const queue = await this.getQueue(queueType);
    if (!queue) {
      return [];
    }

    return queue.getEntries();
  }

  async isPlayerInAnyQueue(playerId: string): Promise<boolean> {
    for (const queue of this.queues.values()) {
      if (queue.isPlayerInQueue(playerId)) {
        return true;
      }
    }

    return false;
  }

  async createMatch(players: Player[], queueType: QueueType): Promise<Match> {
    const matchId = uuidv4();
    const match = new Match(matchId, players, queueType);
    this.matches.push(match);

    // 데이터베이스에 매치 저장
    try {
      const db = await DatabaseConnection.getInstance();

      // 매치 정보 저장
      await db.run(
        'INSERT INTO matches (id, queue_type, created_at) VALUES (?, ?, ?)',
        match.id,
        match.queueType,
        match.createdAt.toISOString()
      );

      // 매치-플레이어 관계 저장
      for (const player of players) {
        await db.run(
          'INSERT INTO match_players (match_id, player_id) VALUES (?, ?)',
          match.id,
          player.id
        );
      }
    } catch (error) {
      console.error('Error creating match in database:', error);
    }

    return match;
  }

  async getRecentMatches(limit: number): Promise<Match[]> {
    return this.matches
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async getPlayerMatches(playerId: string, limit: number): Promise<Match[]> {
    return this.matches
      .filter(match => match.players.some(player => player.id?.toString() === playerId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }
}
