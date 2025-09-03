import { Message } from '../../domain/entities/Message.js';

export interface UserConversation {
	userId: number;
	lastMessage?: Message;
}

export interface MessageRepository {
	save(message: Message): Promise<Message>;
	findById(id: string): Promise<Message | null>;
	findMessagesBetweenUsers(userId1: number, userId2: number, limit?: number, offset?: number, since?: Date): Promise<Message[]>;
	deleteMessage(messageId: string): Promise<void>;
	getUserConversations(userId: number): Promise<UserConversation[]>;
}
