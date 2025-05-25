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
  private entries: QueueEntry[] = [];
  private type: QueueType;

  constructor(type: QueueType) {
    this.type = type;
  }

  public addToQueue(entry: QueueEntry): void {
    // Add entry to the entries array
    // Note: Actual persistence should be handled by the repository
    const existingIndex = this.entries.findIndex(e => e.id === entry.id);
    if (existingIndex >= 0) {
      this.entries[existingIndex] = entry;
    } else {
      this.entries.push(entry);
    }
  }

  public removeFromQueue(playerId: string): QueueEntry | undefined {
    const entryIndex = this.entries.findIndex(e => e.id === playerId);
    if (entryIndex >= 0) {
      const entry = this.entries[entryIndex];
      this.entries.splice(entryIndex, 1);
      return entry;
    }
    return undefined;
  }

  public getEntries(): QueueEntry[] {
    return [...this.entries];
  }

  public getType(): QueueType {
    return this.type;
  }

  public getEntryCount(): number {
    return this.entries.length;
  }

  public getPlayerEntry(playerId: string): QueueEntry | undefined {
    return this.entries.find(e => e.id === playerId);
  }

  public isPlayerInQueue(playerId: string): boolean {
    return this.entries.some(e => e.id === playerId);
  }

  public clearQueue(): void {
    this.entries = [];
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
