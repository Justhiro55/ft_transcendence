import { FastifyInstance } from 'fastify';

export interface WebSocketMessage {
  type: 'chat_message' | 'chat_message_sent' | 'chat_message_received' | 'game_invite' | 'tournament_notification' | 'user_status' | 'friend_request' | 'user_blocked' | 'friend_request_accepted' | 'friend_removed' | 'pong' | 'user_typing';
  data: any;
  userId?: number;
}

export class WebSocketManager {
  private connections = new Map<number, any>();
  private fastify: FastifyInstance;

  constructor(fastify: FastifyInstance) {
    this.fastify = fastify;
  }

  public addConnection(userId: number, socket: any): void {
    this.connections.set(userId, socket);
    this.fastify.log.info(`User ${userId} connected via WebSocket`);

    // Update user online status
    this.updateUserOnlineStatus(userId, true);

    // Handle close and error events properly for Fastify WebSocket
    socket.on('close', () => {
      this.removeConnection(userId);
    });

    socket.on('error', (error: any) => {
      this.fastify.log.error(`WebSocket error for user ${userId}: ${error}`);
      this.removeConnection(userId);
    });
  }

  public removeConnection(userId: number): void {
    this.connections.delete(userId);
    this.fastify.log.info(`User ${userId} disconnected from WebSocket`);

    // Update user online status
    this.updateUserOnlineStatus(userId, false);
  }

  public sendToUser(userId: number, message: WebSocketMessage): boolean {
    console.log(`DEBUG: Attempting to send message to user ${userId}:`, message);
    const connection = this.connections.get(userId);
    console.log(`DEBUG: Connection exists for user ${userId}:`, !!connection);
    
    if (connection) {
      try {
        const messageStr = JSON.stringify(message);
        console.log(`DEBUG: Sending WebSocket message to user ${userId}:`, messageStr);
        connection.send(messageStr);
        console.log(`DEBUG: Successfully sent message to user ${userId}`);
        return true;
      } catch (error) {
        console.error(`DEBUG: Failed to send message to user ${userId}:`, error);
        this.fastify.log.error(`Failed to send message to user ${userId}: ${error}`);
        this.removeConnection(userId);
        return false;
      }
    } else {
      console.log(`DEBUG: No WebSocket connection found for user ${userId}. Available connections:`, Array.from(this.connections.keys()));
    }
    return false;
  }

  public broadcastToUsers(userIds: number[], message: WebSocketMessage): void {
    userIds.forEach(userId => {
      this.sendToUser(userId, message);
    });
  }

  public broadcastToAll(message: WebSocketMessage): void {
    this.connections.forEach((connection, userId) => {
      this.sendToUser(userId, message);
    });
  }

  public isUserOnline(userId: number): boolean {
    return this.connections.has(userId);
  }

  public getOnlineUsers(): number[] {
    return Array.from(this.connections.keys());
  }

  private async updateUserOnlineStatus(userId: number, isOnline: boolean): Promise<void> {
    try {
      // We would need to inject UserRepository here in a real implementation
      // For now, we'll just log it
      this.fastify.log.info(`User ${userId} status: ${isOnline ? 'online' : 'offline'}`);
      
      // Notify friends about status change
      if (this.fastify.wsManager) {
        // This would require FriendRepository to get friends list
        // For now, we'll implement it as a TODO
        this.fastify.log.info(`TODO: Notify friends of user ${userId} about status change`);
      }
    } catch (error) {
      this.fastify.log.error(`Failed to update user ${userId} online status: ${error}`);
    }
  }
}