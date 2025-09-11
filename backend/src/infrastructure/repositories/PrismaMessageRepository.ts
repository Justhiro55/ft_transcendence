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
	offset = 0,
	since?: Date
): Promise<Message[]> {
	const whereClause: any = {
		OR: [
			{ senderId: userId1, receiverId: userId2 },
			{ senderId: userId2, receiverId: userId1 }
		]
	};

	// Add timestamp filter if 'since' parameter is provided
	if (since) {
		whereClause.createdAt = {
			gt: since
		};
	}

	const messages = await this.prisma.message.findMany({
		where: whereClause,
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
	// Get all messages involving this user, grouped by conversation partner
	const conversationsQuery = await this.prisma.$queryRaw<{partner_id: bigint; latest_created_at: Date}[]>`
		SELECT 
			CASE 
				WHEN sender_id = ${userId} THEN receiver_id 
				ELSE sender_id 
			END as partner_id,
			MAX(created_at) as latest_created_at
		FROM messages 
		WHERE sender_id = ${userId} OR receiver_id = ${userId}
		GROUP BY partner_id
		ORDER BY latest_created_at DESC
	`;

	const result: UserConversation[] = [];
	
	for (const conv of conversationsQuery) {
		const partnerId = Number(conv.partner_id);
		
		// Get the actual latest message between this user and the partner
		const latestMessage = await this.prisma.message.findFirst({
			where: {
				OR: [
					{ senderId: userId, receiverId: partnerId },
					{ senderId: partnerId, receiverId: userId }
				]
			},
			orderBy: {
				createdAt: 'desc'
			}
		});

		if (latestMessage) {
			// Map database type to domain type
			let messageType: 'text' | 'game_invite' | 'tournament_notification' = 'text';
			if (latestMessage.type === 'game_invite') {
				messageType = 'game_invite';
			} else if (latestMessage.type === 'tournament_notification') {
				messageType = 'tournament_notification';
			}

			const messageEntity = new Message({
				id: latestMessage.id,
				content: latestMessage.content,
				senderId: latestMessage.senderId,
				receiverId: latestMessage.receiverId,
				type: messageType,
				gameInviteId: latestMessage.gameInviteId || undefined,
				createdAt: latestMessage.createdAt,
				updatedAt: latestMessage.updatedAt
			});

			result.push({
				userId: partnerId,
				lastMessage: messageEntity
			});
		}
	}

	return result;
}

}
