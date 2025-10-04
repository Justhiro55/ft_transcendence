import { FastifyInstance, FastifyPluginOptions } from "fastify";
import fp from "fastify-plugin";
import { WebSocketManager } from "../../infrastructure/services/WebSocketManager.js";

async function websocketRoutes(
  fastify: FastifyInstance,
  options: FastifyPluginOptions
) {
  // Create WebSocket manager
  const wsManager = new WebSocketManager(fastify);

  // Store WebSocket manager in fastify context for use in other parts of the application
  fastify.decorate("wsManager", wsManager);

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

      // URLパラメータからJWTトークンを取得（WebSocketでは直接ヘッダー送信が制限される）
      let token: string | undefined = url.searchParams.get("token") || undefined;

      // フォールバック：Authorizationヘッダーからも試行
      if (!token) {
        const authHeader = request.headers["authorization"];
        if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
          token = authHeader.split(" ")[1];
        }
      }

      // JWT認証の実行
      if (!token) {
        fastify.log.warn(`WebSocket connection rejected: No JWT token provided for user ${userIdNum}`);
        connection.close(1008, "Authentication required");
        return;
      }

      try {
        // JWTトークンを検証
        const decoded = fastify.jwt.verify(token);
        fastify.log.info(`JWT verification successful for user ${userIdNum}`);

        // トークンからユーザーIDを取得し、URLパラメータと照合
        const tokenUserId = (decoded as any).id;
        if (tokenUserId !== userIdNum) {
          fastify.log.warn(`WebSocket connection rejected: Token user ID ${tokenUserId} does not match URL parameter ${userIdNum}`);
          connection.close(1008, "Invalid user credentials");
          return;
        }

        // 認証成功 - 接続を追加
        wsManager.addConnection(userIdNum, connection);
        wsManager.addJwt(userIdNum, token);
        
        fastify.log.info(`WebSocket connection authenticated successfully for user ${userIdNum}`);

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        fastify.log.warn(`WebSocket connection rejected: JWT verification failed for user ${userIdNum} - ${errorMessage}`);
        connection.close(1008, "Invalid token");
        return;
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
      // Unknown message type - could log for debugging if needed
      break;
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
