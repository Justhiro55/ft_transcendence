import { FastifyRequest, FastifyReply, FastifyInstance } from "fastify";
import { ChatService } from "../../application/services/ChatService.js";
import { HttpUserRepository } from "../../infrastructure/repositories/HttpUserRepository.js";

export class ChatController {
  constructor(
    private chatService: ChatService,
    private userRepository: HttpUserRepository
  ) {}

  async sendMessage(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { receiverId, content, type, gameInviteId } = request.body as any;
      const senderId = (request as any).user?.id;

      if (!senderId) {
        reply.code(401).send({ error: "Unauthorized" });
        return null;
      }

      const jwt =
        (request.headers["authorization"] as string)?.replace(
          /^Bearer\s+/i,
          ""
        ) ?? "";
      const result = await this.chatService.sendMessage(
        {
          senderId,
          receiverId,
          content,
          type: type || "text",
          gameInviteId,
        },
        jwt
      );

      if (result.success) {
        // Send WebSocket notification to receiver
        const fastify = request.server as FastifyInstance;
        if (fastify.wsManager) {
          const wsMessage = {
            type: "chat_message_received" as const,
            data: {
              message: result.message,
              partnerId: senderId,
              partnerInfo: result.sender,
              direction: "incoming",
            },
          };
          fastify.wsManager.sendToUser(receiverId, wsMessage);

          // Also send confirmation to sender
          const senderMessage = {
            type: "chat_message_sent" as const,
            data: {
              message: result.message,
              partnerId: receiverId,
              partnerInfo: result.receiver,
              direction: "outgoing",
            },
          };
          fastify.wsManager.sendToUser(senderId, senderMessage);
        }

        reply.send(result);
        return result;
      } else {
        reply.code(400).send(result);
        return null;
      }
    } catch (error) {
      reply.code(500).send({ error: "Internal server error" });
      return null;
    }
  }

  async getMessages(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { userId } = request.params as any;
      const { limit = "50", offset = "0" } = request.query as any;
      const currentUserId = (request as any).user?.id;

      if (!currentUserId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const jwt =
        (request.headers["authorization"] as string)?.replace(
          /^Bearer\s+/i,
          ""
        ) ?? "";
      const result = await this.chatService.getMessagesBetweenUsers(
        {
          userId1: currentUserId,
          userId2: parseInt(userId),
          limit: parseInt(limit),
          offset: parseInt(offset),
        },
        jwt
      );

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: "Internal server error" });
    }
  }

  async sendGameInvite(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { inviteeId, tournamentId, expiresInMinutes } = request.body as any;
      const inviterId = (request as any).user?.id;

      if (!inviterId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const jwt =
        (request.headers["authorization"] as string)?.replace(
          /^Bearer\s+/i,
          ""
        ) ?? "";
      const result = await this.chatService.sendGameInvite(
        {
          inviterId,
          inviteeId,
          tournamentId,
          expiresInMinutes: expiresInMinutes || 5,
        },
        jwt
      );

      // Send WebSocket notification for game invite
      if (result.success && result.message) {
        // Get user info for partnerInfo
        const userInfo = await this.userRepository.findById(inviterId, jwt);
        const partnerInfo = userInfo ? {
          id: userInfo.id!,
          email: userInfo.email,
          displayName: userInfo.displayName || undefined,
          avatar: userInfo.avatar || undefined,
        } : null;

        // Convert Message entity to plain object
        const plainMessage = {
          id: result.message.id,
          content: result.message.content,
          senderId: result.message.senderId,
          receiverId: result.message.receiverId,
          type: result.message.type,
          gameInviteId: result.message.gameInviteId,
          createdAt: result.message.createdAt,
          updatedAt: result.message.updatedAt,
        };

        const fastify = request.server as FastifyInstance;
        if (fastify.wsManager) {
          const wsMessage = {
            type: "chat_message_received" as const,
            data: {
              message: plainMessage,
              partnerId: inviterId,
              partnerInfo: partnerInfo,
              direction: "incoming",
            },
          };
          fastify.wsManager.sendToUser(inviteeId, wsMessage);
        }
      }

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: "Internal server error" });
    }
  }

  async getBlockedUsers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      // This would be implemented in ChatService
      reply.send({ success: true, blockedUsers: [] });
    } catch (error) {
      reply.code(500).send({ error: "Internal server error" });
    }
  }

  async getGameInviteByToken(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { token } = request.params as any;
      const jwt =
        (request.headers["authorization"] as string)?.replace(
          /^Bearer\s+/i,
          ""
        ) ?? "";

      const result = await this.chatService.getGameInviteByToken(token, jwt);
      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: "Internal server error" });
    }
  }

  async acceptGameInvite(request: FastifyRequest, reply: FastifyReply) {
    const { token } = request.body as any;
    const accepter = (request as any).user?.id;
    const jwt =
      (request.headers["authorization"] as string)?.replace(
        /^Bearer\s+/i,
        ""
      ) ?? "";
    const result = await this.chatService.acceptGameInvite(
      token,
      jwt,
      accepter
    );
    reply.send(result);
  }

  async getConversations(request: FastifyRequest, reply: FastifyReply) {
    try {
      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const jwt =
        (request.headers["authorization"] as string)?.replace(
          /^Bearer\s+/i,
          ""
        ) ?? "";
      const result = await this.chatService.getUserConversations(userId, jwt);
      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: "Internal server error" });
    }
  }

  async sendNotification(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { recipientIds, content } = request.body as any;

      const userId = (request as any).user?.id;

      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      if (
        !recipientIds ||
        !Array.isArray(recipientIds) ||
        recipientIds.length === 0
      ) {
        return reply
          .code(400)
          .send({ error: "recipientIds array is required" });
      }

      if (!content) {
        return reply.code(400).send({ error: "content is required" });
      }

      const jwt =
        (request.headers["authorization"] as string)?.replace(
          /^Bearer\s+/i,
          ""
        ) ?? "";

      const result = await this.chatService.sendNotification(
        {
          recipientIds,
          content,
          systemAccountId: userId,
        },
        jwt
      );

      // Get user info for partnerInfo
      const userInfo = await this.userRepository.findById(userId, jwt);
      const partnerInfo = userInfo
        ? {
            id: userInfo.id!,
            email: userInfo.email,
            displayName: userInfo.displayName || undefined,
            avatar: userInfo.avatar || undefined,
          }
        : null;

      const fastify = request.server as FastifyInstance;
      if (fastify.wsManager && result.success && result.messages) {
        // Send individual WebSocket messages using the returned message objects
        for (const message of result.messages) {
          const wsMessage = {
            type: "chat_message_received" as const,
            data: {
              message: message,
              partnerId: userId,
              partnerInfo: partnerInfo,
              direction: "incoming",
            },
          };
          fastify.wsManager.sendToUser(message.receiverId, wsMessage);
        }
      }

      reply.send(result);
    } catch (error) {
      reply.code(500).send({ error: "Internal server error" });
    }
  }
}
