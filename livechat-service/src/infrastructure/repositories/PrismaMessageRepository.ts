import { PrismaClient } from '../../generated/prisma/index.js';
import { Message } from '../../domain/entities/Message.js';
import { MessageRepository, UserConversation } from '../../application/ports/MessageRepository.js';

export class PrismaMessageRepository implements MessageRepository {
	constructor(private prisma: PrismaClient) {}

	async save(message: Message): Promise<Message> {
		const data = {
			content: message.content,
			senderId: message.senderId,
			receiverId: message.receiverId,
			type: message.type,
			gameInviteId: message.gameInviteId,
		};

		const savedMessage = message.id
			? await this.prisma.message.update({
					where: { id: message.id },
					data
			  })
			: await this.prisma.message.create({ data });

		return new Message({
			id: savedMessage.id,
			content: savedMessage.content,
			senderId: savedMessage.senderId,
			receiverId: savedMessage.receiverId,
			type: savedMessage.type as 'text' | 'game_invite' | 'tournament_notification',
			gameInviteId: savedMessage.gameInviteId || undefined,
			createdAt: savedMessage.createdAt,
			updatedAt: savedMessage.updatedAt
		});
	}

	async findById(id: string): Promise<Message | null> {
		const message = await this.prisma.message.findUnique({
			where: { id }
		});

		if (!message) return null;

		return new Message({
			id: message.id,
			content: message.content,
			senderId: message.senderId,
			receiverId: message.receiverId,
			type: message.type as 'text' | 'game_invite' | 'tournament_notification',
			gameInviteId: message.gameInviteId || undefined,
			createdAt: message.createdAt,
			updatedAt: message.updatedAt
		});
	}

	async findMessagesBetweenUsers(
	userId1: number,
	userId2: number,
	limit = 50,
	offset = 0
): Promise<Message[]> {
	const messages = await this.prisma.message.findMany({
		where: {
			OR: [
				{ senderId: userId1, receiverId: userId2 },
				{ senderId: userId2, receiverId: userId1 }
			]
		},
		orderBy: { createdAt: 'asc' }, // Change to ascending order for chat display
		take: limit,
		skip: offset
	});

	return messages.map(
		message =>
			new Message({
				id: message.id,
				content: message.content,
				senderId: message.senderId,
				receiverId: message.receiverId,
				type: message.type as 'text' | 'game_invite' | 'tournament_notification',
				gameInviteId: message.gameInviteId || undefined,
				createdAt: message.createdAt,
				updatedAt: message.updatedAt
			})
	);
}

	async deleteMessage(messageId: string): Promise<void> {
		await this.prisma.message.delete({
			where: { id: messageId }
		});
	}

	async getUserConversations(userId: number): Promise<UserConversation[]> {
	// Get all unique users that have messaged or been messaged by this user
	const conversations = await this.prisma.$queryRaw<{userId: bigint; lastMessageId: string | null}[]>`
		SELECT DISTINCT 
			CASE 
				WHEN sender_id = ${userId} THEN receiver_id 
				ELSE sender_id 
			END as userId,
			(
				SELECT id FROM messages m2 
				WHERE (
					(m2.sender_id = ${userId} AND m2.receiver_id = CASE WHEN sender_id = ${userId} THEN receiver_id ELSE sender_id END) 
					OR 
					(m2.receiver_id = ${userId} AND m2.sender_id = CASE WHEN sender_id = ${userId} THEN receiver_id ELSE sender_id END)
				)
				ORDER BY m2.created_at DESC 
				LIMIT 1
			) as lastMessageId
		FROM messages 
		WHERE sender_id = ${userId} OR receiver_id = ${userId}
		ORDER BY lastMessageId DESC
	`;

	const result: UserConversation[] = [];

	for (const conv of conversations) {
		const userConversation: UserConversation = {
			userId: Number(conv.userId) // Convert BigInt to number
		};

		// Get the last message if exists
		if (conv.lastMessageId) {
			const lastMessage = await this.findById(conv.lastMessageId);
			if (lastMessage) {
				userConversation.lastMessage = lastMessage;
			}
		}

		result.push(userConversation);
	}

	return result;
}

}
