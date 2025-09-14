import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import fp from 'fastify-plugin';
import { WebSocketManager } from '../../infrastructure/services/WebSocketManager.js';

async function websocketRoutes(fastify: FastifyInstance, options: FastifyPluginOptions) {
  console.log('DEBUG: WebSocket routes registering...');
  
  // Create WebSocket manager
  const wsManager = new WebSocketManager(fastify);

  // Store WebSocket manager in fastify context for use in other parts of the application
  fastify.decorate('wsManager', wsManager);
  
  console.log('DEBUG: WebSocket manager decorated, fastify.wsManager =', !!fastify.wsManager);

  fastify.get('/ws', { websocket: true }, (connection: any, request) => {
      console.log('DEBUG: WebSocket connection attempt, URL:', request.url);
      
      const url = new URL(request.url, `https://${request.headers.host}`);
      const userId = url.searchParams.get('userId');
      
      console.log('DEBUG: Extracted userId from WebSocket URL:', userId);

      if (!userId || isNaN(parseInt(userId))) {
        console.log('DEBUG: Invalid userId, closing connection');
        connection.close(1008, 'Invalid userId parameter');
        return;
      }

      const userIdNum = parseInt(userId);
      console.log('DEBUG: WebSocket connection established for user:', userIdNum);
      
      // Add connection to manager
      wsManager.addConnection(userIdNum, connection);

      // Handle incoming messages
      connection.on('message', (message: any) => {
        console.log('DEBUG: WebSocket message received from user', userIdNum, ':', message.toString());
        try {
          const data = JSON.parse(message.toString());
          handleWebSocketMessage(userIdNum, data, wsManager, fastify);
        } catch (error) {
          console.error('DEBUG: Failed to parse WebSocket message:', error);
          fastify.log.error(`Failed to parse WebSocket message: ${error}`);
        }
      });
    });
}

function handleWebSocketMessage(userId: number, message: any, wsManager: WebSocketManager, fastify: FastifyInstance) {
  switch (message.type) {
    case 'ping':
      wsManager.sendToUser(userId, { type: 'pong', data: { timestamp: Date.now() } });
      break;
    
    case 'chat_message':
      // This would be handled by the chat service
      fastify.log.info(`Chat message from user ${userId}:`, message.data);
      break;
    
    case 'typing_start':
      // Notify other user that this user is typing
      if (message.data.receiverId) {
        wsManager.sendToUser(message.data.receiverId, {
          type: 'user_typing',
          data: { userId, typing: true }
        });
      }
      break;
    
    case 'typing_stop':
      // Notify other user that this user stopped typing
      if (message.data.receiverId) {
        wsManager.sendToUser(message.data.receiverId, {
          type: 'user_typing',
          data: { userId, typing: false }
        });
      }
      break;
    
    default:
      fastify.log.warn(`Unknown WebSocket message type: ${message.type}`);
  }
}

// Export as fastify-plugin to make decorations available across contexts
export default fp(websocketRoutes, {
  name: 'websocketRoutes'
});

// Type declaration for FastifyInstance
declare module 'fastify' {
  interface FastifyInstance {
    wsManager: WebSocketManager;
  }
}