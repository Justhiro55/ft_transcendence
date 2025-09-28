import {
  FastifyInstance,
  FastifyPluginOptions,
  FastifyRequest,
  FastifyReply,
} from "fastify";
import { container } from "../../config/di.plugin.js";
import { ChatController } from "../controllers/ChatController.js";
import { MTLSServiceAuth } from "../../infrastructure/auth/MTLSServiceAuth.js";

interface SendMessageBody {
  receiverId: number;
  content: string;
  type?: string;
  gameInviteId?: string;
}

interface GetMessagesParams {
  userId: string;
}

interface GetMessagesQuerystring {
  limit?: string;
  offset?: string;
}

interface BlockUserBody {
  blockedId: number;
}

interface SendGameInviteBody {
  inviteeId: number;
  tournamentId?: number;
  expiresInMinutes?: number;
}

interface AcceptGameInviteBody {
  token?: string;
  tournamentId?: number;
}

interface SendNotificationBody {
  recipientIds: number[];
  content: string;
  systemAccountId?: number;
}

export default async function chatRoutes(
  fastify: FastifyInstance,
  options: FastifyPluginOptions
) {
  const chatController = container.resolve<ChatController>("chatController");
  const mtlsAuth = container.resolve<MTLSServiceAuth>("mtlsAuth");

  // Send message
  fastify.post<{ Body: SendMessageBody }>(
    "/messages",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["receiverId", "content"],
          properties: {
            receiverId: { type: "number" },
            content: { type: "string", minLength: 1 },
            type: { type: "string", default: "text" },
            gameInviteId: { type: "string" },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Body: SendMessageBody }>,
      reply: FastifyReply
    ) => {
      try {
        const { receiverId, content, type, gameInviteId } = request.body;
        const senderId = (request as any).user?.id;

        if (!senderId) {
          return reply.code(401).send({ error: "Unauthorized" });
        }

        const result = await chatController.sendMessage(request, reply);

        // Handle WebSocket real-time notification
        if (result && result.success && result.message && fastify.wsManager) {
          console.log(
            "DEBUG: WebSocketManager available in routes:",
            !!fastify.wsManager
          );

          // 互換性のため、従来のchat_messageタイプも送信（リアルタイム性維持）
          console.log(
            "DEBUG: Sending legacy chat_message to sender:",
            senderId,
            "partner:",
            receiverId,
            result.receiver?.email
          );
          const legacySenderResult = fastify.wsManager.sendToUser(senderId, {
            type: "chat_message",
            data: {
              ...result.message,
              partnerId: receiverId,
              partnerInfo: result.receiver,
              partnerEmail: result.receiver?.email,
              partnerDisplayName:
                result.receiver?.displayName || result.receiver?.email,
              direction: "sent",
              // 明確な識別情報
              conversationWith: {
                id: receiverId,
                email: result.receiver?.email,
                displayName: result.receiver?.displayName,
              },
            },
          });

          console.log(
            "DEBUG: Sending legacy chat_message to receiver:",
            receiverId,
            "partner:",
            senderId,
            result.sender?.email
          );
          const legacyReceiverResult = fastify.wsManager.sendToUser(
            receiverId,
            {
              type: "chat_message",
              data: {
                ...result.message,
                partnerId: senderId,
                partnerInfo: result.sender,
                partnerEmail: result.sender?.email,
                partnerDisplayName:
                  result.sender?.displayName || result.sender?.email,
                direction: "received",
                // 明確な識別情報
                conversationWith: {
                  id: senderId,
                  email: result.sender?.email,
                  displayName: result.sender?.displayName,
                },
              },
            }
          );

          // 新しい詳細な通知も送信（将来の拡張用）
          console.log("DEBUG: Sending detailed message to sender:", senderId);
          const detailedSenderResult = fastify.wsManager.sendToUser(senderId, {
            type: "chat_message_sent",
            data: {
              message: result.message,
              chatPartner: result.receiver,
              conversation: {
                partnerId: receiverId,
                partnerInfo: result.receiver,
              },
              direction: "sent",
            },
          });

          console.log(
            "DEBUG: Sending detailed message to receiver:",
            receiverId
          );
          const detailedReceiverResult = fastify.wsManager.sendToUser(
            receiverId,
            {
              type: "chat_message_received",
              data: {
                message: result.message,
                chatPartner: result.sender,
                conversation: {
                  partnerId: senderId,
                  partnerInfo: result.sender,
                },
                direction: "received",
              },
            }
          );

          console.log(
            "DEBUG: Legacy sender result:",
            legacySenderResult,
            "Detailed sender result:",
            detailedSenderResult
          );
          console.log(
            "DEBUG: Legacy receiver result:",
            legacyReceiverResult,
            "Detailed receiver result:",
            detailedReceiverResult
          );
        } else if (!fastify.wsManager) {
          console.log("DEBUG: WebSocketManager not available in routes");
        }
      } catch (error) {
        console.error("Error in chat message route:", error);
      }
    }
  );

  // Get messages between users
  fastify.get<{
    Params: GetMessagesParams;
    Querystring: GetMessagesQuerystring;
  }>(
    "/messages/:userId",
    {
      onRequest: [fastify.authenticate],
      schema: {
        params: {
          type: "object",
          required: ["userId"],
          properties: {
            userId: { type: "string", pattern: "^[0-9]+$" },
          },
        },
        querystring: {
          type: "object",
          properties: {
            limit: { type: "string", pattern: "^[0-9]+$", default: "50" },
            offset: { type: "string", pattern: "^[0-9]+$", default: "0" },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{
        Params: GetMessagesParams;
        Querystring: GetMessagesQuerystring;
      }>,
      reply: FastifyReply
    ) => {
      await chatController.getMessages(request, reply);
    }
  );

  // Send game invite
  fastify.post<{ Body: SendGameInviteBody }>(
    "/game-invite",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["inviteeId", "tournamentId"],
          properties: {
            inviteeId: { type: "number" },
            tournamentId: { type: "number" },
            expiresInMinutes: {
              type: "number",
              minimum: 1,
              maximum: 60,
              default: 5,
            },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Body: SendGameInviteBody }>,
      reply: FastifyReply
    ) => {
      await chatController.sendGameInvite(request, reply);
    }
  );

  // Get game invite by token
  fastify.get(
    "/game-invite/:token",
    {
      onRequest: [fastify.authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      await chatController.getGameInviteByToken(request, reply);
    }
  );

  fastify.post<{ Body: AcceptGameInviteBody }>(
    "/game-invite/accept",
    {
      onRequest: [fastify.authenticate],
      schema: {
        body: {
          type: "object",
          required: ["token", "tournamentId"],
          properties: {
            token: { type: "string" },
            tournamentId: { type: "number" },
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Body: AcceptGameInviteBody }>,
      reply: FastifyReply
    ) => {
      await chatController.acceptGameInvite(request, reply);
    }
  );

  // Get user conversations
  fastify.get(
    "/conversations",
    {
      onRequest: [fastify.authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      await chatController.getConversations(request, reply);
    }
  );

  // Send tournament notification (mTLS専用エンドポイント)
  fastify.post<{ Body: SendNotificationBody }>(
    "/notification",
    {
      // mTLS authentication for service-to-service communication
      onRequest: [
        async (request, reply) => {
          await mtlsAuth.authenticate(request, reply);
        }
      ],
      schema: {
        body: {
          type: "object",
          required: ["recipientIds", "content"],
          properties: {
            recipientIds: {
              type: "array",
              items: { type: "number" },
              minItems: 1
            },
            content: { type: "string", minLength: 1 },
            systemAccountId: { type: "number", default: 1 }
          },
        },
      },
    },
    async (
      request: FastifyRequest<{ Body: SendNotificationBody }>,
      reply: FastifyReply
    ) => {
      await chatController.sendNotification(request, reply);
    }
  );
}
