import { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';
import { FriendService } from '../../application/services/FriendService.js';

export class FriendController {
  constructor(
    private friendService: FriendService,
    private fastify: FastifyInstance
  ) {}

  async addFriend(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { friendId } = request.body as any;
      const userId = (request as any).user?.id;
      const userEmail = (request as any).user?.email;

      this.fastify.log.info(`[FriendController] addFriend called - userId: ${userId}, userEmail: ${userEmail}, friendId: ${friendId}`);

      if (!userId) {
        this.fastify.log.error(`[FriendController] Unauthorized - no userId in request`);
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      if (!friendId) {
        this.fastify.log.error(`[FriendController] Bad request - no friendId provided`);
        return reply.code(400).send({ error: 'friendId is required' });
      }

      this.fastify.log.info(`[FriendController] Calling friendService.addFriend with userId: ${userId}, friendId: ${friendId}`);
      
      const result = await this.friendService.addFriend({
        userId,
        friendId
      });

      this.fastify.log.info(`[FriendController] friendService.addFriend result: ${JSON.stringify(result)}`);
      reply.send(result);
    } catch (error) {
      this.fastify.log.error(`[FriendController] Error in addFriend: ${error}`);
      reply.code(500).send({ error: 'Internal server error' });
    }
  }


  async removeFriend(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { friendId } = request.params as any;
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.friendService.removeFriend({
        userId,
        friendId: parseInt(friendId)
      });

      // if (result.success) {
      //   // Notify the friend that they were removed
      //   if (this.fastify.wsManager) {
      //     this.fastify.wsManager.sendToUser(parseInt(friendId), {
      //       type: 'friend_removed',
      //       data: { userId }
      //     });
      //   }
      // }

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async getFriends(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.friendService.getFriends({ userId });
      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

}