import { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';
import { FriendService } from '../../application/services/FriendService.js';

export class FriendController {
  constructor(
    private friendService: FriendService,
    private fastify: FastifyInstance
  ) {}

  async sendFriendRequest(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { receiverId } = request.body as any;
      const requesterId = (request as any).user?.id;

      if (!requesterId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.friendService.sendFriendRequest({
        requesterId,
        receiverId
      });

      // if (result.success && result.friendship) {
      //   // Send real-time notification via WebSocket
      //   if (this.fastify.wsManager) {
      //     this.fastify.wsManager.sendToUser(receiverId, {
      //       type: 'friend_request',
      //       data: result.friendship
      //     });
      //   }

      //   reply.send(result);
      // } else {
      //   reply.code(400).send(result);
      // }
      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async acceptFriendRequest(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { requestId } = request.params as any;
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.friendService.acceptFriendRequest({
        requestId: parseInt(requestId),
        userId
      });

      // if (result.success && result.friendship) {
      //   // Notify the requester that their request was accepted
      //   if (this.fastify.wsManager) {
      //     this.fastify.wsManager.sendToUser(result.friendship.requesterId, {
      //       type: 'friend_request_accepted',
      //       data: result.friendship
      //     });
      //   }
      // }

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async declineFriendRequest(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { requestId } = request.params as any;
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.friendService.declineFriendRequest({
        requestId: parseInt(requestId),
        userId
      });

      reply.send(result);
    } catch (error) {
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

  async getFriendRequests(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.friendService.getFriendRequests({ userId });
      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async searchUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { query } = request.query as any;
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      if (!query || query.length < 2) {
        return reply.send({ success: true, users: [] });
      }

      // We need to inject UserService here. For now, use a placeholder implementation
      // In a real implementation, this would use UserService.searchUsers
      reply.send({ success: true, users: [] });
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }
}