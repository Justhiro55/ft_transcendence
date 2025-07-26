import { PrismaClient } from '../../generated/prisma/index.js';
import { Message } from '../../domain/entities/Message.js';
import { MessageRepository } from '../../application/ports/MessageRepository.js';

export class PrismaMessageRepository implements MessageRepository {
	constructor(private prisma: PrismaClient) {}

	async save(message: Message): Promise<Message> {
		const data = {
			content: message.content,
			senderId: message.senderId,
			receiverId: message.receiverId,
			type: message.type,
			gameInviteId: message.gameInviteId,
			isRead: message.isRead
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
			isRead: savedMessage.isRead,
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
			isRead: message.isRead,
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
			orderBy: { createdAt: 'desc' },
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
					isRead: message.isRead,
					createdAt: message.createdAt,
					updatedAt: message.updatedAt
				})
		);
	}

	async markAsRead(messageId: string): Promise<void> {
		await this.prisma.message.update({
			where: { id: messageId },
			data: { isRead: true }
		});
	}

	async deleteMessage(messageId: string): Promise<void> {
		await this.prisma.message.delete({
			where: { id: messageId }
		});
	}

	async countUnreadMessages(userId: number): Promise<number> {
		return await this.prisma.message.count({
			where: {
				receiverId: userId,
				isRead: false
			}
		});
	}
}