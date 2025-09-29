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

	// Use raw SQL to get conversations with latest messages
	const conversationsRaw = await this.prisma.$queryRaw<{
		partner_id: bigint;
		latest_message_id: string;
		content: string;
		sender_id: bigint;
		receiver_id: bigint;
		type: string;
		game_invite_id: string | null;
		created_at: bigint;
		updated_at: bigint;
	}[]>`
		SELECT 
			CASE 
				WHEN m1.sender_id = ${userId} THEN m1.receiver_id 
				ELSE m1.sender_id 
			END as partner_id,
			m1.id as latest_message_id,
			m1.content,
			m1.sender_id,
			m1.receiver_id,
			m1.type,
			m1.game_invite_id,
			m1.created_at,
			m1.updated_at
		FROM messages m1
		WHERE (m1.sender_id = ${userId} OR m1.receiver_id = ${userId})
		AND m1.created_at = (
			SELECT MAX(m2.created_at)
			FROM messages m2
			WHERE (m2.sender_id = ${userId} OR m2.receiver_id = ${userId})
			AND (
				(m2.sender_id = m1.sender_id AND m2.receiver_id = m1.receiver_id) OR
				(m2.sender_id = m1.receiver_id AND m2.receiver_id = m1.sender_id)
			)
		)
		ORDER BY m1.created_at DESC
	`;


	const result: UserConversation[] = [];

	for (const row of conversationsRaw) {
		const partnerId = Number(row.partner_id);
		
		// Create Message entity from raw data
		const messageEntity = new Message({
			id: row.latest_message_id,
			content: row.content,
			senderId: Number(row.sender_id),
			receiverId: Number(row.receiver_id),
			type: (row.type === 'game_invite') ? 'game_invite' : 
			      (row.type === 'tournament_notification') ? 'tournament_notification' : 'text',
			gameInviteId: row.game_invite_id || undefined,
			createdAt: new Date(Number(row.created_at)),
			updatedAt: new Date(Number(row.updated_at))
		});


		result.push({
			userId: partnerId,
			lastMessage: messageEntity
		});
	}


	return result;
}

}
