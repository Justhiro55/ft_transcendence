import { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';
import { ChatService } from '../../application/services/ChatService.js';

export class ChatController {
  constructor(
    private chatService: ChatService
  ) {}

  async sendMessage(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { receiverId, content, type, gameInviteId } = request.body as any;
      const senderId = (request as any).user?.id;

      if (!senderId) {
        reply.code(401).send({ error: 'Unauthorized' });
        return null;
      }

      const result = await this.chatService.sendMessage({
        senderId,
        receiverId,
        content,
        type: type || 'text',
        gameInviteId
      });

      if (result.success) {
        reply.send(result);
        return result;
      } else {
        reply.code(400).send(result);
        return null;
      }
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
      return null;
    }
  }

  async getMessages(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { userId } = request.params as any;
      const { limit = '50', offset = '0', since } = request.query as any;
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      // Parse the 'since' parameter if provided
      let sinceDate: Date | undefined;
      if (since) {
        sinceDate = new Date(since);
        if (isNaN(sinceDate.getTime())) {
          return reply.code(400).send({ error: 'Invalid since parameter. Must be a valid ISO date string.' });
        }
      }

      const result = await this.chatService.getMessagesBetweenUsers({
        userId1: currentUserId,
        userId2: parseInt(userId),
        limit: parseInt(limit),
        offset: parseInt(offset),
        since: sinceDate
      });

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async blockUser(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { blockedId } = request.body as any;
      const blockerId = (request as any).user?.id;

      if (!blockerId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.chatService.blockUser({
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

      const result = await this.chatService.unblockUser({
        blockerId,
        blockedId
      });

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async sendGameInvite(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { inviteeId, expiresInMinutes } = request.body as any;
      const inviterId = (request as any).user?.id;

      if (!inviterId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.chatService.sendGameInvite({
        inviterId,
        inviteeId,
        expiresInMinutes: expiresInMinutes || 5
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

      // This would be implemented in ChatService
      reply.send({ success: true, blockedUsers: [] });
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }

  async getConversations(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }

      const result = await this.chatService.getUserConversations(userId);
      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: 'Internal server error' });
    }
  }
}