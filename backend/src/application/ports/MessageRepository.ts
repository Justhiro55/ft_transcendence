import { Message } from '../../domain/entities/Message.js';

export interface MessageRepository {
	save(message: Message): Promise<Message>;
	findById(id: string): Promise<Message | null>;
	findMessagesBetweenUsers(userId1: number, userId2: number, limit?: number, offset?: number): Promise<Message[]>;
	markAsRead(messageId: string): Promise<void>;
	deleteMessage(messageId: string): Promise<void>;
	countUnreadMessages(userId: number): Promise<number>;
}