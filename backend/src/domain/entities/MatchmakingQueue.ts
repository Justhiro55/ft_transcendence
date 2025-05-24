import { Player } from './Player.js';
import { MatchPreferences } from '../../application/services/MatchmakingService.js';

export enum QueueType {
  CASUAL = 'casual',
  RANKED = 'ranked',
  TOURNAMENT = 'tournament'
}

export interface QueueEntry {
  id: string;
  player: Player;
  skill: number;
  joinedAt: Date;
  type: QueueType;
  preferences?: MatchPreferences;
}

export class MatchmakingQueue {
  private entries: Map<string, QueueEntry> = new Map();
  private type: QueueType;

  constructor(type: QueueType) {
    this.type = type;
  }

  public addToQueue(entry: QueueEntry): void {
    this.entries.set(entry.id, entry);
  }

  public removeFromQueue(playerId: string): QueueEntry | undefined {
    const entry = this.entries.get(playerId);
    if (entry) {
      this.entries.delete(playerId);
    }
    return entry;
  }

  public getEntries(): QueueEntry[] {
    return Array.from(this.entries.values());
  }

  public getType(): QueueType {
    return this.type;
  }

  public getEntryCount(): number {
    return this.entries.size;
  }

  public getPlayerEntry(playerId: string): QueueEntry | undefined {
    return this.entries.get(playerId);
  }

  public isPlayerInQueue(playerId: string): boolean {
    return this.entries.has(playerId);
  }

  public clearQueue(): void {
    this.entries.clear();
  }
}

export class Match {
  id: string;
  players: Player[];
  queueType: QueueType;
  createdAt: Date;

  constructor(id: string, players: Player[], queueType: QueueType) {
    this.id = id;
    this.players = players;
    this.queueType = queueType;
    this.createdAt = new Date();
  }
}
