import { FastifyRequest, FastifyReply } from 'fastify';
import { ChatService } from '../../application/services/ChatService.js';

export class ChatController {
	constructor(private chatService: ChatService) {}

	async sendMessage(request: FastifyRequest, reply: FastifyReply) {
		try {
			const { receiverId, content, type, gameInviteId } = request.body as {
				receiverId: number;
				content: string;
				type?: 'text' | 'game_invite' | 'tournament_notification';
				gameInviteId?: string;
			};

			// Get sender ID from JWT token (assuming it's in request.user)
			const senderId = (request as any).user?.id;
			if (!senderId) {
				return reply.status(401).send({ error: 'Unauthorized' });
			}

			const result = await this.chatService.sendMessage({
				senderId,
				receiverId,
				content,
				type,
				gameInviteId
			});

			if (!result.success) {
				return reply.status(400).send({ error: result.error });
			}

			return reply.status(201).send({
				success: true,
				message: result.message
			});
		} catch (error) {
			return reply.status(500).send({ error: 'Internal server error' });
		}
	}

	async getMessages(request: FastifyRequest, reply: FastifyReply) {
		try {
			const { userId } = request.params as { userId: string };
			const { limit, offset } = request.query as { limit?: string; offset?: string };

			// Get current user ID from JWT token
			const currentUserId = (request as any).user?.id;
			if (!currentUserId) {
				return reply.status(401).send({ error: 'Unauthorized' });
			}

			const result = await this.chatService.getMessagesBetweenUsers({
				userId1: currentUserId,
				userId2: parseInt(userId),
				limit: limit ? parseInt(limit) : undefined,
				offset: offset ? parseInt(offset) : undefined
			});

			if (!result.success) {
				return reply.status(400).send({ error: result.error });
			}

			return reply.status(200).send({
				success: true,
				messages: result.messages
			});
		} catch (error) {
			return reply.status(500).send({ error: 'Internal server error' });
		}
	}

	async blockUser(request: FastifyRequest, reply: FastifyReply) {
		try {
			const { userId } = request.params as { userId: string };

			// Get current user ID from JWT token
			const currentUserId = (request as any).user?.id;
			if (!currentUserId) {
				return reply.status(401).send({ error: 'Unauthorized' });
			}

			const result = await this.chatService.blockUser({
				blockerId: currentUserId,
				blockedId: parseInt(userId)
			});

			if (!result.success) {
				return reply.status(400).send({ error: result.error });
			}

			return reply.status(201).send({
				success: true,
				block: result.block
			});
		} catch (error) {
			return reply.status(500).send({ error: 'Internal server error' });
		}
	}

	async unblockUser(request: FastifyRequest, reply: FastifyReply) {
		try {
			const { userId } = request.params as { userId: string };

			// Get current user ID from JWT token
			const currentUserId = (request as any).user?.id;
			if (!currentUserId) {
				return reply.status(401).send({ error: 'Unauthorized' });
			}

			const result = await this.chatService.unblockUser({
				blockerId: currentUserId,
				blockedId: parseInt(userId)
			});

			if (!result.success) {
				return reply.status(400).send({ error: result.error });
			}

			return reply.status(200).send({
				success: true
			});
		} catch (error) {
			return reply.status(500).send({ error: 'Internal server error' });
		}
	}

	async sendGameInvite(request: FastifyRequest, reply: FastifyReply) {
		try {
			const { userId } = request.params as { userId: string };
			const { expiresInMinutes } = request.body as { expiresInMinutes?: number };

			// Get current user ID from JWT token
			const currentUserId = (request as any).user?.id;
			if (!currentUserId) {
				return reply.status(401).send({ error: 'Unauthorized' });
			}

			const result = await this.chatService.sendGameInvite({
				inviterId: currentUserId,
				inviteeId: parseInt(userId),
				expiresInMinutes
			});

			if (!result.success) {
				return reply.status(400).send({ error: result.error });
			}

			return reply.status(201).send({
				success: true,
				gameInvite: result.gameInvite,
				message: result.message
			});
		} catch (error) {
			return reply.status(500).send({ error: 'Internal server error' });
		}
	}

	async markMessageAsRead(request: FastifyRequest, reply: FastifyReply) {
		try {
			const { messageId } = request.params as { messageId: string };

			// Get current user ID from JWT token
			const currentUserId = (request as any).user?.id;
			if (!currentUserId) {
				return reply.status(401).send({ error: 'Unauthorized' });
			}

			const result = await this.chatService.markMessageAsRead(messageId, currentUserId);

			if (!result.success) {
				return reply.status(400).send({ error: result.error });
			}

			return reply.status(200).send({
				success: true
			});
		} catch (error) {
			return reply.status(500).send({ error: 'Internal server error' });
		}
	}
}