import { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';
import { BlockService } from '../../application/services/BlockService.js';

export class BlockController {
  constructor(
    private blockService: BlockService
  ) {}

  private logRequest(operation: string, blockerId: number, targetId: number = 0, additionalInfo: any = {}) {
    console.log(`[BlockController] ${operation} - BlockerId: ${blockerId}, TargetId: ${targetId}, Timestamp: ${new Date().toISOString()}`, additionalInfo);
  }

  private logError(operation: string, blockerId: number, targetId: number = 0, error: any) {
    console.error(`[BlockController] Error in ${operation} - BlockerId: ${blockerId}, TargetId: ${targetId}, Timestamp: ${new Date().toISOString()}`, error);
  }

  async blockUser(request: FastifyRequest, reply: FastifyReply) {
    let blockerId = 0;
    let blockedId = 0;

    try {
      const { blockedId: targetId } = request.body as any;
      blockerId = (request as any).user?.id;
      blockedId = targetId;

      this.logRequest('BLOCK_USER_REQUEST', blockerId, blockedId, { 
        userAgent: request.headers['user-agent'],
        ip: request.ip
      });

      if (!blockerId) {
        this.logRequest('BLOCK_USER_AUTH_FAILED', 0, blockedId, { reason: 'No user ID in token' });
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.blockService.blockUser({
        blockerId,
        blockedId
      });

      this.logRequest('BLOCK_USER_RESPONSE', blockerId, blockedId, { success: result.success });
      reply.send(result);
    } catch (error) {
      this.logError('BLOCK_USER_EXCEPTION', blockerId, blockedId, error);
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async unblockUser(request: FastifyRequest, reply: FastifyReply) {
    let blockerId = 0;
    let blockedId = 0;

    try {
      const { blockedId: targetId } = request.body as any;
      blockerId = (request as any).user?.id;
      blockedId = targetId;

      this.logRequest('UNBLOCK_USER_REQUEST', blockerId, blockedId, { 
        userAgent: request.headers['user-agent'],
        ip: request.ip
      });

      if (!blockerId) {
        this.logRequest('UNBLOCK_USER_AUTH_FAILED', 0, blockedId, { reason: 'No user ID in token' });
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.blockService.unblockUser({
        blockerId,
        blockedId
      });

      this.logRequest('UNBLOCK_USER_RESPONSE', blockerId, blockedId, { success: result.success });
      reply.send(result);
    } catch (error) {
      this.logError('UNBLOCK_USER_EXCEPTION', blockerId, blockedId, error);
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async getBlockedUsers(request: FastifyRequest, reply: FastifyReply) {
    let userId = 0;

    try {
      userId = (request as any).user?.id;

      this.logRequest('GET_BLOCKED_USERS_REQUEST', userId, 0, { 
        userAgent: request.headers['user-agent'],
        ip: request.ip
      });

      if (!userId) {
        this.logRequest('GET_BLOCKED_USERS_AUTH_FAILED', 0, 0, { reason: 'No user ID in token' });
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.blockService.getBlockedUsers(userId);

      this.logRequest('GET_BLOCKED_USERS_RESPONSE', userId, 0, { 
        success: result.success,
        count: result.blockedUsers?.length || 0
      });

      reply.send(result);
    } catch (error) {
      this.logError('GET_BLOCKED_USERS_EXCEPTION', userId, 0, error);
      reply.code(500).send({ error: 'Internal server error' });
    }
  }
  async isBlocked(request: FastifyRequest, reply: FastifyReply) {
    let blockerId = 0;
    let blockedId = 0;

    try {
      const { blockerId: bId, blockedId: blId } = request.query as any;
      blockerId = Number(bId);
      blockedId = Number(blId);

      this.logRequest('IS_BLOCKED_REQUEST', blockerId, blockedId, { 
        userAgent: request.headers['user-agent'],
        ip: request.ip
      });

      if (!blockerId || !blockedId || isNaN(blockerId) || isNaN(blockedId)) {
        this.logRequest('IS_BLOCKED_VALIDATION_FAILED', blockerId, blockedId, { 
          reason: 'Invalid blockerId or blockedId'
        });
        return reply.code(400).send({ error: 'blockerId and blockedId are required and must be valid numbers' });
      }

      const result = await this.blockService.isBlocked(blockerId, blockedId);

      this.logRequest('IS_BLOCKED_RESPONSE', blockerId, blockedId, { 
        success: result.success,
        isBlocked: result.isBlocked
      });

      reply.send(result);
    } catch (error) {
      this.logError('IS_BLOCKED_EXCEPTION', blockerId, blockedId, error);
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async checkMultipleBlockStatus(request: FastifyRequest, reply: FastifyReply) {
    let blockerId = 0;

    try {
      blockerId = (request as any).user?.id;
      const { targetUserIds } = request.body as any;

      this.logRequest('CHECK_MULTIPLE_BLOCK_REQUEST', blockerId, 0, { 
        userAgent: request.headers['user-agent'],
        ip: request.ip,
        targetUserIds,
        targetCount: targetUserIds?.length || 0
      });

      if (!blockerId) {
        this.logRequest('CHECK_MULTIPLE_BLOCK_AUTH_FAILED', 0, 0, { reason: 'No user ID in token' });
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      if (!Array.isArray(targetUserIds) || targetUserIds.length === 0) {
        this.logRequest('CHECK_MULTIPLE_BLOCK_VALIDATION_FAILED', blockerId, 0, { 
          reason: 'targetUserIds must be a non-empty array',
          received: typeof targetUserIds
        });
        return reply.code(400).send({ error: 'targetUserIds must be a non-empty array' });
      }

      if (targetUserIds.some(id => !Number.isInteger(id) || id <= 0)) {
        this.logRequest('CHECK_MULTIPLE_BLOCK_VALIDATION_FAILED', blockerId, 0, { 
          reason: 'All targetUserIds must be positive integers',
          targetUserIds
        });
        return reply.code(400).send({ error: 'All targetUserIds must be positive integers' });
      }

      const result = await this.blockService.checkMultipleBlockStatus(blockerId, targetUserIds);

      this.logRequest('CHECK_MULTIPLE_BLOCK_RESPONSE', blockerId, 0, { 
        success: result.success,
        resultCount: result.blockStatuses?.length || 0,
        blockedCount: result.blockStatuses?.filter(s => s.isBlocked).length || 0
      });

      reply.send(result);
    } catch (error) {
      this.logError('CHECK_MULTIPLE_BLOCK_EXCEPTION', blockerId, 0, error);
      reply.code(500).send({ error: 'Internal server error' });
    }
  }
}