import { FastifyRequest, FastifyReply } from 'fastify';
import { MatchmakingService } from '../../application/services/MatchmakingService.js';
import { QueueType } from '../../domain/entities/MatchmakingQueue.js';
import { Player } from '../../domain/entities/Player.js';
import { Alias } from '../../domain/value-objects/Alias.js';
import { PlayerRepository } from '../../application/ports/PlayerRepository.js';

interface JoinQueueBody {
  playerId: string;
  queueType: QueueType;
  skill?: number;
  preferences?: {
    maps?: string[];
    powerUps?: boolean;
    [key: string]: unknown;
  };
}

interface LeaveQueueBody {
  playerId: string;
  queueType: QueueType;
}

interface QueueTypeParams {
  queueType: QueueType;
}

interface PlayerIdParams {
  playerId: string;
}

interface LimitQuery {
  limit?: number;
}

export class MatchmakingController {
  constructor(
    private readonly matchmakingService: MatchmakingService,
    private readonly playerRepository: PlayerRepository
  ) {}

  async joinQueue(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerId, queueType, skill, preferences } = request.body as JoinQueueBody;

      // 데이터베이스에서 실제 플레이어 정보 가져오기
      const player = await this.playerRepository.findById(parseInt(playerId));

      if (!player) {
        reply.code(404).send({
          success: false,
          error: `Player with ID ${playerId} not found`
        });
        return;
      }

      const entry = await this.matchmakingService.joinQueue(
        player,
        queueType,
        skill || 1000,
        preferences
      );

      reply.code(200).send({
        success: true,
        data: entry
      });
    } catch (error) {
      reply.code(400).send({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async leaveQueue(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerId, queueType } = request.body as LeaveQueueBody;

      const entry = await this.matchmakingService.leaveQueue(playerId, queueType);

      if (!entry) {
        reply.code(404).send({
          success: false,
          error: 'Player not found in queue'
        });
        return;
      }

      reply.code(200).send({
        success: true,
        data: entry
      });
    } catch (error) {
      reply.code(400).send({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getPlayersInQueue(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { queueType } = request.params as QueueTypeParams;

      const players = await this.matchmakingService.getPlayersInQueue(queueType);

      reply.code(200).send({
        success: true,
        data: players
      });
    } catch (error) {
      reply.code(400).send({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getRecentMatches(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { limit } = request.query as LimitQuery;

      const matches = await this.matchmakingService.getRecentMatches(limit || 10);

      reply.code(200).send({
        success: true,
        data: matches
      });
    } catch (error) {
      reply.code(400).send({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async getPlayerMatches(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerId } = request.params as PlayerIdParams;
      const { limit } = request.query as LimitQuery;

      const matches = await this.matchmakingService.getPlayerMatches(playerId, limit || 10);

      reply.code(200).send({
        success: true,
        data: matches
      });
    } catch (error) {
      reply.code(400).send({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}
