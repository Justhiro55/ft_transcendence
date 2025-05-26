import { Match, QueueEntry, QueueType } from '../../domain/entities/MatchmakingQueue.js';
import { Player } from '../../domain/entities/Player.js';
import { MatchmakingRepository } from '../ports/MatchmakingRepository.js';
import { GameService } from './GameService.js';
import { v4 as uuidv4 } from 'uuid';

export interface MatchPreferences {
  maps?: string[];
  powerUps?: boolean;
  [key: string]: unknown;
}

export interface GameOptions {
  id: string;
  players: string[];
  type: string;
  status: string;
  matchId: string;
  startTime: Date;
}

export class MatchmakingService {
  private readonly matchmakingRepository: MatchmakingRepository;
  private readonly gameService: GameService;
  private matchmakingIntervals: Map<QueueType, NodeJS.Timeout> = new Map();
  private skillRangeIncreaseRate = 50;
  private initialSkillRange = 100;
  private maxWaitTime = 60 * 1000;

  constructor(matchmakingRepository: MatchmakingRepository, gameService: GameService) {
    this.matchmakingRepository = matchmakingRepository;
    this.gameService = gameService;
    this.initializeQueues();
  }

  private async initializeQueues(): Promise<void> {
    for (const type of Object.values(QueueType)) {
      await this.matchmakingRepository.createQueue(type as QueueType);
      this.startMatchmaking(type as QueueType);
    }
  }

  public async joinQueue(
    player: Player,
    queueType: QueueType,
    skill: number = 1000,
    preferences?: MatchPreferences
  ): Promise<QueueEntry> {
    const isInQueue = await this.matchmakingRepository.isPlayerInAnyQueue(player.id!);
    if (isInQueue) {
      throw new Error('Player is already in a queue');
    }

    return this.matchmakingRepository.addToQueue(queueType, player, skill, preferences);
  }

  public async leaveQueue(playerId: string, queueType: QueueType): Promise<QueueEntry | undefined> {
    return this.matchmakingRepository.removeFromQueue(queueType, playerId);
  }

  public async getPlayersInQueue(queueType: QueueType): Promise<QueueEntry[]> {
    return this.matchmakingRepository.getPlayersInQueue(queueType);
  }

  public async getRecentMatches(limit: number = 10): Promise<Match[]> {
    return this.matchmakingRepository.getRecentMatches(limit);
  }

  public async getPlayerMatches(playerId: string, limit: number = 10): Promise<Match[]> {
    return this.matchmakingRepository.getPlayerMatches(playerId, limit);
  }

  private startMatchmaking(queueType: QueueType): void {
    if (this.matchmakingIntervals.has(queueType)) {
      clearInterval(this.matchmakingIntervals.get(queueType)!);
    }

    const interval = setInterval(async () => {
      try {
        await this.processMatchmaking(queueType);
      } catch (error) {
        console.error(`Error in matchmaking for ${queueType}:`, error);
      }
    }, 5000);

    this.matchmakingIntervals.set(queueType, interval);
  }

  private async processMatchmaking(queueType: QueueType): Promise<void> {
    const queue = await this.matchmakingRepository.getQueue(queueType);
    if (!queue || queue.getEntryCount() < 2) {
      return;
    }

    const entries = queue.getEntries();
    const matches: QueueEntry[][] = [];
    const matchedPlayers = new Set<string>();

    for (const entry of entries) {
      if (matchedPlayers.has(entry.id)) continue;

      const waitTime = Date.now() - entry.joinedAt.getTime();
      const skillRange = this.initialSkillRange +
        Math.floor(waitTime / 10000) * this.skillRangeIncreaseRate;

      const matchCandidates = entries.filter((candidate: QueueEntry) =>
        !matchedPlayers.has(candidate.id) &&
        candidate.id !== entry.id &&
        Math.abs(candidate.skill - entry.skill) <= skillRange
      );

      const requiredPlayers = queueType === QueueType.TOURNAMENT ? 4 : 2;

      if (matchCandidates.length >= requiredPlayers - 1) {
        matchCandidates.sort((a: QueueEntry, b: QueueEntry) =>
          Math.abs(a.skill - entry.skill) - Math.abs(b.skill - entry.skill)
        );

        const selectedPlayers = [entry, ...matchCandidates.slice(0, requiredPlayers - 1)];
        matches.push(selectedPlayers);

        selectedPlayers.forEach((p: QueueEntry) => matchedPlayers.add(p.id));
      }
      else if (waitTime > this.maxWaitTime) {
        const availablePlayers = entries.filter(p =>
          !matchedPlayers.has(p.id) && p.id !== entry.id
        );

        if (availablePlayers.length >= requiredPlayers - 1) {
          const selectedPlayers = [entry, ...availablePlayers.slice(0, requiredPlayers - 1)];
          matches.push(selectedPlayers);
          selectedPlayers.forEach(p => matchedPlayers.add(p.id));
        }
      }
    }

    for (const matchEntries of matches) {
      const players = matchEntries.map(entry => entry.player);

      for (const entry of matchEntries) {
        await this.matchmakingRepository.removeFromQueue(queueType, entry.id);
      }

      const match = await this.matchmakingRepository.createMatch(players, queueType);

      try {
        await this.gameService.createGame({
          id: uuidv4(),
          players: players.map(p => p.id!),
          type: queueType === QueueType.TOURNAMENT ? 'tournament' : 'standard',
          status: 'waiting',
          matchId: match.id,
          startTime: new Date()
        });
      } catch (error) {
        console.error('Failed to create game for match:', error);
      }
    }
  }

  public stopMatchmaking(): void {
    for (const interval of this.matchmakingIntervals.values()) {
      clearInterval(interval);
    }
    this.matchmakingIntervals.clear();
  }
}
