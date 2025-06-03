import { Match, MatchmakingQueue, QueueEntry, QueueType } from '../../domain/entities/MatchmakingQueue.js';
import { Player } from '../../domain/entities/Player.js';
import { MatchmakingRepository as IMatchmakingRepository } from '../../application/ports/MatchmakingRepository.js';
import { PrismaClient } from '../../generated/prisma/index.js';
import { v4 as uuidv4 } from 'uuid';
import { Alias } from '../../domain/value-objects/Alias.js';

export class PrismaMatchmakingRepository implements IMatchmakingRepository {
  constructor(private prisma: PrismaClient) {}

  async createQueue(type: QueueType): Promise<MatchmakingQueue> {
    return new MatchmakingQueue(type);
  }

  async getQueue(type: QueueType): Promise<MatchmakingQueue | null> {
    const queue = new MatchmakingQueue(type);
    try {
      const entries = await this.prisma.queueEntry.findMany({
        where: { queueType: type },
        include: { player: true },
        orderBy: { joinedAt: 'asc' }
      });

      for (const entry of entries) {
        const player = new Player({
          id: entry.player.id,
          alias: new Alias(entry.player.alias),
          isTwoFactorEnabled: entry.player.isTwoFactorEnabled,
          passwordHash: entry.player.passwordHash || undefined,
          twoFactorSecret: entry.player.twoFactorSecret || undefined
        });

        const queueEntry: QueueEntry = {
          id: player.id!,
          player,
          skill: entry.skill,
          joinedAt: entry.joinedAt,
          type: type,
          preferences: entry.preferences ? JSON.parse(entry.preferences) : undefined
        };
        queue.addToQueue(queueEntry);
      }
      return queue;
    } catch (error) {
      console.error(`Error loading queue entries for ${type}:`, error);
      return null;
    }
  }

  async addToQueue(queueType: QueueType, player: Player, skill: number, preferences?: Record<string, unknown>): Promise<QueueEntry> {
    if (!player.id) {
      throw new Error('Player must have an ID to join the queue');
    }

    const entry: QueueEntry = {
      id: player.id,
      player,
      skill,
      joinedAt: new Date(),
      type: queueType,
      preferences
    };

    try {
      const entryId = uuidv4();
      await this.prisma.queueEntry.create({
        data: {
          id: entryId,
          playerId: player.id,
          queueType,
          skill,
          joinedAt: entry.joinedAt,
          preferences: preferences ? JSON.stringify(preferences) : null
        }
      });
    } catch (error) {
      console.error('Error adding to queue in DB:', error);
      throw error;
    }

    return entry;
  }

  async removeFromQueue(queueType: QueueType, playerId: number): Promise<QueueEntry | undefined> {
    try {
      const entryWithPlayer = await this.prisma.queueEntry.findFirst({
        where: {
          playerId,
          queueType
        },
        include: { player: true }
      });

      if (!entryWithPlayer) {
        return undefined;
      }

      const player = new Player({
        id: entryWithPlayer.player.id,
        alias: new Alias(entryWithPlayer.player.alias),
        isTwoFactorEnabled: entryWithPlayer.player.isTwoFactorEnabled,
        passwordHash: entryWithPlayer.player.passwordHash || undefined,
        twoFactorSecret: entryWithPlayer.player.twoFactorSecret || undefined
      });

      const entryToReturn: QueueEntry = {
        id: player.id!,
        player,
        skill: entryWithPlayer.skill,
        joinedAt: entryWithPlayer.joinedAt,
        type: entryWithPlayer.queueType as QueueType,
        preferences: entryWithPlayer.preferences ? JSON.parse(entryWithPlayer.preferences) : undefined
      };

      await this.prisma.queueEntry.deleteMany({
        where: {
          playerId,
          queueType
        }
      });

      return entryToReturn;
    } catch (error) {
      console.error('Error removing from queue in DB:', error);
      return undefined;
    }
  }

  async getPlayersInQueue(queueType: QueueType): Promise<QueueEntry[]> {
    try {
      const entriesWithPlayers = await this.prisma.queueEntry.findMany({
        where: { queueType },
        include: { player: true },
        orderBy: { joinedAt: 'asc' }
      });

      return entriesWithPlayers.map(entry => {
        const player = new Player({
          id: entry.player.id,
          alias: new Alias(entry.player.alias),
          isTwoFactorEnabled: entry.player.isTwoFactorEnabled,
          passwordHash: entry.player.passwordHash || undefined,
          twoFactorSecret: entry.player.twoFactorSecret || undefined
        });

        return {
          id: player.id!,
          player,
          skill: entry.skill,
          joinedAt: entry.joinedAt,
          type: entry.queueType as QueueType,
          preferences: entry.preferences ? JSON.parse(entry.preferences) : undefined
        };
      });
    } catch (error) {
      console.error(`Error loading players in queue ${queueType}:`, error);
      return [];
    }
  }

  async isPlayerInAnyQueue(playerId: number): Promise<boolean> {
    try {
      const count = await this.prisma.queueEntry.count({
        where: { playerId }
      });
      return count > 0;
    } catch (error) {
      console.error('Error checking if player is in any queue:', error);
      return false;
    }
  }

  async createMatch(players: Player[], queueType: QueueType): Promise<Match> {
    const match: Match = {
      id: uuidv4(),
      players,
      queueType,
      createdAt: new Date()
    };

    return match;
  }

  async getRecentMatches(limit: number): Promise<Match[]> {
    try {
      const games = await this.prisma.game.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          players: {
            include: { player: true }
          }
        }
      });

      return games.map(game => {
        const players = game.players.map(gp => new Player({
          id: gp.player.id,
          alias: new Alias(gp.player.alias),
          isTwoFactorEnabled: gp.player.isTwoFactorEnabled,
          passwordHash: gp.player.passwordHash || undefined,
          twoFactorSecret: gp.player.twoFactorSecret || undefined
        }));

        return {
          id: game.id,
          players,
          queueType: 'ranked' as QueueType,
          createdAt: game.createdAt
        };
      });
    } catch (error) {
      console.error('Error getting recent matches:', error);
      return [];
    }
  }

  async getPlayerMatches(playerId: number, limit: number): Promise<Match[]> {
    try {
      const games = await this.prisma.game.findMany({
        where: {
          players: {
            some: { playerId }
          }
        },
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          players: {
            include: { player: true }
          }
        }
      });

      return games.map(game => {
        const players = game.players.map(gp => new Player({
          id: gp.player.id,
          alias: new Alias(gp.player.alias),
          isTwoFactorEnabled: gp.player.isTwoFactorEnabled,
          passwordHash: gp.player.passwordHash || undefined,
          twoFactorSecret: gp.player.twoFactorSecret || undefined
        }));

        return {
          id: game.id,
          players,
          queueType: 'ranked' as QueueType,
          createdAt: game.createdAt
        };
      });
    } catch (error) {
      console.error('Error getting player matches:', error);
      return [];
    }
  }
}
