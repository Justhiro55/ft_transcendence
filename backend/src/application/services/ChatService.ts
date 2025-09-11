import { Message } from '../../domain/entities/Message.js';
import { Block } from '../../domain/entities/Block.js';
import { GameInvite } from '../../domain/entities/GameInvite.js';
import { MessageRepository } from '../ports/MessageRepository.js';
import { BlockRepository } from '../ports/BlockRepository.js';
import { GameInviteRepository } from '../ports/GameInviteRepository.js';
import { UserRepository } from '../ports/UserRepository.js';

export interface SendMessageInput {
	senderId: number;
	receiverId: number;
	content: string;
	type?: 'text' | 'game_invite' | 'tournament_notification';
	gameInviteId?: string;
}

export interface SendMessageOutput {
	success: boolean;
	message?: any;
	sender?: {
		id: number;
		email: string;
		displayName?: string;
		avatar?: string;
	};
	receiver?: {
		id: number;
		email: string;
		displayName?: string;
		avatar?: string;
	};
	error?: string;
}

export interface GetMessagesInput {
	userId1: number;
	userId2: number;
	limit?: number;
	offset?: number;
	since?: Date;
}

export interface GetMessagesOutput {
	success: boolean;
	messages?: any[];
	error?: string;
}

export interface BlockUserInput {
	blockerId: number;
	blockedId: number;
}

export interface BlockUserOutput {
	success: boolean;
	block?: Block;
	error?: string;
}

export interface UnblockUserInput {
	blockerId: number;
	blockedId: number;
}

export interface UnblockUserOutput {
	success: boolean;
	error?: string;
}

export interface SendGameInviteInput {
	inviterId: number;
	inviteeId: number;
	expiresInMinutes?: number;
}

export interface SendGameInviteOutput {
	success: boolean;
	gameInvite?: GameInvite;
	message?: Message;
	error?: string;
}

export interface ConversationInfo {
	userId: number;
	user: {
		id: number;
		email: string;
		displayName?: string;
		avatar?: string;
		isOnline?: boolean;
	};
	lastMessage?: any;
	unreadCount: number;
}

export interface GetUserConversationsOutput {
	success: boolean;
	conversations?: ConversationInfo[];
	error?: string;
}

export class ChatService {
	constructor(
	private messageRepository: MessageRepository,
	private blockRepository: BlockRepository,
	private gameInviteRepository: GameInviteRepository,
	private userRepository: UserRepository
) {}

	async sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
	try {
		// Check if sender exists
		const sender = await this.userRepository.findById(input.senderId);
		if (!sender) {
			return { success: false, error: 'Sender not found' };
		}

		// Check if receiver exists
		const receiver = await this.userRepository.findById(input.receiverId);
		if (!receiver) {
			return { success: false, error: 'Receiver not found' };
		}

		// Check if receiver has blocked sender
		const isBlocked = await this.blockRepository.isBlocked(input.receiverId, input.senderId);
		if (isBlocked) {
			return { success: false, error: 'You are blocked by this user' };
		}

		// Create message
		const message = new Message({
			content: input.content,
			senderId: input.senderId,
			receiverId: input.receiverId,
			type: input.type || 'text',
			gameInviteId: input.gameInviteId,
		});

		const savedMessage = await this.messageRepository.save(message);

		const plainMessage = {
			id: savedMessage.id,
			content: savedMessage.content,
			senderId: savedMessage.senderId,
			receiverId: savedMessage.receiverId,
			type: savedMessage.type,
			gameInviteId: savedMessage.gameInviteId,
			createdAt: savedMessage.createdAt,
			updatedAt: savedMessage.updatedAt
		};

		const senderInfo = {
			id: sender.id!,
			email: sender.email,
			displayName: sender.displayName || undefined,
			avatar: sender.avatar || undefined
		};

		const receiverInfo = {
			id: receiver.id!,
			email: receiver.email,
			displayName: receiver.displayName || undefined,
			avatar: receiver.avatar || undefined
		};

		return { 
			success: true, 
			message: plainMessage,
			sender: senderInfo,
			receiver: receiverInfo
		};

	} catch (error) {
		return { success: false, error: `Failed to send message: ${error}` };
	}
}

	async getMessagesBetweenUsers(input: GetMessagesInput): Promise<GetMessagesOutput> {
	try {
		// Check if user1 has blocked user2 or vice versa
		const isUser1BlockedByUser2 = await this.blockRepository.isBlocked(input.userId2, input.userId1);
		const isUser2BlockedByUser1 = await this.blockRepository.isBlocked(input.userId1, input.userId2);

		if (isUser1BlockedByUser2 || isUser2BlockedByUser1) {
			return { success: true, messages: [] }; // Return empty if blocked
		}

		const messages = await this.messageRepository.findMessagesBetweenUsers(
			input.userId1,
			input.userId2,
			input.limit,
			input.offset,
			input.since
		);

		// Convert Message entities to plain objects
		const plainMessages = messages.map(message => ({
			id: message.id,
			content: message.content,
			senderId: message.senderId,
			receiverId: message.receiverId,
			type: message.type,
			gameInviteId: message.gameInviteId,
			createdAt: message.createdAt,
			updatedAt: message.updatedAt
		}));

		return { success: true, messages: plainMessages };

	} catch (error) {
		return { success: false, error: `Failed to get messages: ${error}` };
	}
}

	async blockUser(input: BlockUserInput): Promise<BlockUserOutput> {
		try {
			// Check if users exist
			const blocker = await this.userRepository.findById(input.blockerId);
			const blocked = await this.userRepository.findById(input.blockedId);

			if (!blocker || !blocked) {
				return { success: false, error: 'User not found' };
			}

			// Check if already blocked
			const existingBlock = await this.blockRepository.findByBlockerAndBlocked(
				input.blockerId,
				input.blockedId
			);

			if (existingBlock) {
				return { success: false, error: 'User is already blocked' };
			}

			// Create block
			const block = new Block({
				blockerId: input.blockerId,
				blockedId: input.blockedId
			});

			const savedBlock = await this.blockRepository.save(block);
			return { success: true, block: savedBlock };

		} catch (error) {
			return { success: false, error: `Failed to block user: ${error}` };
		}
	}

	async unblockUser(input: UnblockUserInput): Promise<UnblockUserOutput> {
		try {
			// Check if block exists
			const existingBlock = await this.blockRepository.findByBlockerAndBlocked(
				input.blockerId,
				input.blockedId
			);

			if (!existingBlock) {
				return { success: false, error: 'User is not blocked' };
			}

			await this.blockRepository.delete(input.blockerId, input.blockedId);
			return { success: true };

		} catch (error) {
			return { success: false, error: `Failed to unblock user: ${error}` };
		}
	}

	async sendGameInvite(input: SendGameInviteInput): Promise<SendGameInviteOutput> {
		try {
			// Check if users exist
			const inviter = await this.userRepository.findById(input.inviterId);
			const invitee = await this.userRepository.findById(input.inviteeId);

			if (!inviter || !invitee) {
				return { success: false, error: 'User not found' };
			}

			// Check if invitee has blocked inviter
			const isBlocked = await this.blockRepository.isBlocked(input.inviteeId, input.inviterId);
			if (isBlocked) {
				return { success: false, error: 'You are blocked by this user' };
			}

			// Check for existing pending invites
			const pendingInvites = await this.gameInviteRepository.findPendingInvitesBetweenUsers(
				input.inviterId,
				input.inviteeId
			);

			if (pendingInvites.length > 0) {
				return { success: false, error: 'A game invite is already pending' };
			}

			// Create game invite
			const expiresAt = new Date();
			expiresAt.setMinutes(expiresAt.getMinutes() + (input.expiresInMinutes || 5));

			const gameInvite = new GameInvite({
				inviterId: input.inviterId,
				inviteeId: input.inviteeId,
				status: 'pending',
				expiresAt
			});

			const savedGameInvite = await this.gameInviteRepository.save(gameInvite);

			// Create invitation message
			const inviteMessage = new Message({
				content: `${inviter.email} invited you to play Pong!`,
				senderId: input.inviterId,
				receiverId: input.inviteeId,
				type: 'game_invite',
				gameInviteId: savedGameInvite.id,
			});

			const savedMessage = await this.messageRepository.save(inviteMessage);

			return { success: true, gameInvite: savedGameInvite, message: savedMessage };

		} catch (error) {
			return { success: false, error: `Failed to send game invite: ${error}` };
		}
	}

	async getUserConversations(userId: number): Promise<GetUserConversationsOutput> {
	try {
		// Get all unique users that have messaged or been messaged by this user
		const userConversations = await this.messageRepository.getUserConversations(userId);

		const conversations: ConversationInfo[] = [];

		for (const conversation of userConversations) {
			// Get the other user's information
			const otherUser = await this.userRepository.findById(conversation.userId);
			if (!otherUser) continue;

			// Check if this user is blocked
			const isBlocked = await this.blockRepository.isBlocked(userId, conversation.userId);
			if (isBlocked) continue;

			// Get the last message and convert to plain object
			let plainLastMessage = undefined;
			if (conversation.lastMessage) {
				plainLastMessage = {
					id: conversation.lastMessage.id,
					content: conversation.lastMessage.content,
					senderId: conversation.lastMessage.senderId,
					receiverId: conversation.lastMessage.receiverId,
					type: conversation.lastMessage.type,
					gameInviteId: conversation.lastMessage.gameInviteId,
					createdAt: conversation.lastMessage.createdAt,
					updatedAt: conversation.lastMessage.updatedAt
				};
			}

			// Create conversation info
			const conversationInfo: ConversationInfo = {
				userId: conversation.userId,
				user: {
					id: otherUser.id!,
					email: otherUser.email,
					displayName: otherUser.displayName || undefined,
					avatar: otherUser.avatar || undefined,
					isOnline: otherUser.isOnline || false
				},
				lastMessage: plainLastMessage,
				unreadCount: 0 // TODO: implement unread count
			};

			conversations.push(conversationInfo);
		}

		// Sort by last message timestamp (newest first)
		conversations.sort((a, b) => {
			const aTime = a.lastMessage?.createdAt || new Date(0);
			const bTime = b.lastMessage?.createdAt || new Date(0);
			return new Date(bTime).getTime() - new Date(aTime).getTime();
		});

		return { success: true, conversations };

	} catch (error) {
		return { success: false, error: `Failed to get user conversations: ${error}` };
	}
}

	async markMessageAsRead(messageId: string, userId: number): Promise<{ success: boolean; error?: string }> {
		try {
			// TODO: Implement mark as read functionality when message read status is added to schema
			console.log(`Mark message ${messageId} as read for user ${userId}`);
			return { success: true };
		} catch (error) {
			return { success: false, error: `Failed to mark message as read: ${error}` };
		}
	}
}
