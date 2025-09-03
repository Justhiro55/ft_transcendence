import { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';
import { BlockService } from '../../application/services/BlockService.js';

export class BlockController {
  constructor(
    private blockService: BlockService
  ) {}

  async blockUser(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { blockedId } = request.body as any;
      const blockerId = (request as any).user?.id;

      if (!blockerId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.blockService.blockUser({
        blockerId,
        blockedId
      });

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async unblockUser(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { blockedId } = request.body as any;
      const blockerId = (request as any).user?.id;

      if (!blockerId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.blockService.unblockUser({
        blockerId,
        blockedId
      });

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async getBlockedUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      // This would be implemented in blockService
      reply.send({ success: true, blockedUsers: [] });
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }
  async isBlocked(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { blockerId, blockedId } = request.query as any;
      if (!blockerId || !blockedId) {
        return reply.code(400).send({ error: 'blockerId and blockedId are required' });
      }
      const result = await this.blockService.isBlocked(Number(blockerId), Number(blockedId));
      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }
}