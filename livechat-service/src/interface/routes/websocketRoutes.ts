import { FastifyInstance, FastifyPluginOptions } from "fastify";
import fp from "fastify-plugin";
import { WebSocketManager } from "../../infrastructure/services/WebSocketManager.js";

async function websocketRoutes(
  fastify: FastifyInstance,
  options: FastifyPluginOptions
) {
  console.log("DEBUG: WebSocket routes registering...");

  // Create WebSocket manager
  const wsManager = new WebSocketManager(fastify);

  // Store WebSocket manager in fastify context for use in other parts of the application
  fastify.decorate("wsManager", wsManager);

  console.log(
    "DEBUG: WebSocket manager decorated, fastify.wsManager =",
    fastify.wsManager
  );

  fastify.get(
    "/ws",
    { websocket: true } as any,
    (connection: any, request) => {
      const url = new URL(request.url, `https://${request.headers.host}`);
      const userId = url.searchParams.get("userId");

      if (!userId || isNaN(parseInt(userId))) {
        connection.close(1008, "Invalid userId parameter");
        return;
      }

      const userIdNum = parseInt(userId);

      // AuthorizationヘッダーからJWTを取得
      let token: string | undefined = undefined;
      const authHeader = request.headers["authorization"];
      if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        token = authHeader.split(" ")[1];
      }

      // Add connection to manager
      wsManager.addConnection(userIdNum, connection);
      if (token) {
        wsManager.addJwt(userIdNum, token);
      }
      // Handle incoming messages
      connection.on("message", (message: any) => {
        try {
          const data = JSON.parse(message.toString());
          handleWebSocketMessage(userIdNum, data, wsManager, fastify);
        } catch (error) {
          fastify.log.error(`Failed to parse WebSocket message: ${error}`);
        }
      });
    }
  );
}

function handleWebSocketMessage(
  userId: number,
  message: any,
  wsManager: WebSocketManager,
  fastify: FastifyInstance
) {
  switch (message.type) {
    case "ping":
      wsManager.sendToUser(userId, {
        type: "pong",
        data: { timestamp: Date.now() },
      });
      break;

    case "chat_message":
      // This would be handled by the chat service
      fastify.log.info(`Chat message from user ${userId}:`, message.data);
      break;

    case "typing_start":
      // Notify other user that this user is typing
      if (message.data.receiverId) {
        wsManager.sendToUser(message.data.receiverId, {
          type: "user_typing",
          data: { userId, typing: true },
        });
      }
      break;

    case "typing_stop":
      // Notify other user that this user stopped typing
      if (message.data.receiverId) {
        wsManager.sendToUser(message.data.receiverId, {
          type: "user_typing",
          data: { userId, typing: false },
        });
      }
      break;

    default:
      fastify.log.warn(`Unknown WebSocket message type: ${message.type}`);
  }
}

// Export as fastify-plugin to make decorations available across contexts
export default fp(websocketRoutes, {
  name: "websocketRoutes",
});

// Type declaration for FastifyInstance
declare module "fastify" {
  interface FastifyInstance {
    wsManager: WebSocketManager;
  }
}
