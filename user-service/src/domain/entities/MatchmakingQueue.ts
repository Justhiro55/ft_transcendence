import { Player } from './Player.js';
import { MatchPreferences } from '../../application/services/MatchmakingService.js';

export enum QueueType {
  STANDARD = 'standard',
  TOURNAMENT = 'tournament'
}

export interface QueueEntry {
  id: number;
  player: Player;
  skill: number;
  joinedAt: Date;
  type: QueueType;
  preferences?: MatchPreferences;
}

export class MatchmakingQueue {
  private type: QueueType;
  private entries: QueueEntry[] = [];

  constructor(type: QueueType) {
    this.type = type;
  }

  public getType(): QueueType {
    return this.type;
  }

  public getEntries(): QueueEntry[] {
    return [...this.entries];
  }

  public getEntryCount(): number {
    return this.entries.length;
  }

  public addToQueue(entry: QueueEntry): void {
    const existingIndex = this.entries.findIndex(e => e.player.id === entry.player.id);
    if (existingIndex !== -1) {
      this.entries[existingIndex] = entry;
    } else {
      this.entries.push(entry);
    }
  }

  public removeFromQueue(playerId: number): QueueEntry | undefined {
    const index = this.entries.findIndex(e => e.player.id === playerId);
    if (index !== -1) {
      const entry = this.entries[index];
      this.entries.splice(index, 1);
      return entry;
    }
    return undefined;
  }

  public clear(): void {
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
