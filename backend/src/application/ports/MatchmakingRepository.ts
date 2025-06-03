import { Match, MatchmakingQueue, QueueEntry, QueueType } from '../../domain/entities/MatchmakingQueue.js';
import { Player } from '../../domain/entities/Player.js';
import { MatchPreferences } from '../services/MatchmakingService.js';

export interface MatchmakingRepository {
  createQueue(type: QueueType): Promise<MatchmakingQueue>;
  getQueue(type: QueueType): Promise<MatchmakingQueue | null>;
  addToQueue(queueType: QueueType, player: Player, skill: number, preferences?: MatchPreferences): Promise<QueueEntry>;
  removeFromQueue(queueType: QueueType, playerId: number): Promise<QueueEntry | undefined>;
  getPlayersInQueue(queueType: QueueType): Promise<QueueEntry[]>;
  isPlayerInAnyQueue(playerId: number): Promise<boolean>;

  createMatch(players: Player[], queueType: QueueType): Promise<Match>;
  getRecentMatches(limit: number): Promise<Match[]>;
  getPlayerMatches(playerId: number, limit: number): Promise<Match[]>;
}
