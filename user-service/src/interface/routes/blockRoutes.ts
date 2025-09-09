import { FastifyInstance, FastifyPluginOptions, FastifyRequest, FastifyReply } from 'fastify';
import { container } from '../../config/di.plugin.js';
import { BlockController } from '../controllers/BlockController.js';

interface BlockUserBody {
  blockedId: number;
}

export default async function BlockRoutes(fastify: FastifyInstance, options: FastifyPluginOptions) {
  const blockController = container.resolve<BlockController>('blockController');

  // Block user
  fastify.post<{ Body: BlockUserBody }>('/block', {
    onRequest: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['blockedId'],
        properties: {
          blockedId: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{ Body: BlockUserBody }>, reply: FastifyReply) => {
    await blockController.blockUser(request, reply);
  });

  // Unblock user
  fastify.post<{ Body: BlockUserBody }>('/unblock', {
    onRequest: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['blockedId'],
        properties: {
          blockedId: { type: 'number' }
        }
      }
    }
  }, async (request: FastifyRequest<{ Body: BlockUserBody }>, reply: FastifyReply) => {
    await blockController.unblockUser(request, reply);
  });

  // Get blocked users
  fastify.get('/blocked', {
    onRequest: [fastify.authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    await blockController.getBlockedUsers(request, reply);
  });

  // Check if user is blocked (single user)
  fastify.get('/is-blocked', {
    onRequest: [fastify.authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    await blockController.isBlocked(request, reply);
  });

  // Check multiple users block status (batch operation)
  fastify.post('/check-multiple', {
    onRequest: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['targetUserIds'],
        properties: {
          targetUserIds: {
            type: 'array',
            items: { type: 'number' },
            minItems: 1,
            maxItems: 100
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    await blockController.checkMultipleBlockStatus(request, reply);
  });
}