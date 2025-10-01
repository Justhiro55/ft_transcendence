export interface Message {
	id: string;
	content: string;
	senderId: number;
	receiverId: number;
	type: 'text' | 'game_invite' | 'tournament_notification';
	gameInviteId?: string;
	createdAt: Date;
	updatedAt?: Date;
	_isOptimistic?: boolean;
	_isOptimisticReplacement?: boolean;
	_replacedOptimistic?: boolean;
}

export interface User {
	id: number;
	email: string;
	displayName?: string;
	avatar?: string;
	isOnline?: boolean;
	lastSeen?: string;
}

export interface ChatConversation {
	userId: number;
	user: User;
	lastMessage?: Message;
	messages: Message[];
}

export interface WebSocketMessage {
	type: 'chat_message' | 'chat_message_sent' | 'chat_message_received' | 'user_status' | 'game_invite' | 'tournament_notification' | 'friend_request' | 'friend_request_accepted' | 'friend_removed' | 'user_blocked' | 'user_typing' | 'pong';
	senderId?: number;
	receiverId?: number;
	data: {
		message?: Message;
		partnerId?: number;
		partnerInfo?: { email: string; displayName?: string; avatar?: string; isOnline?: boolean; lastSeen?: string };
		conversationWith?: { email: string; displayName?: string; avatar?: string; isOnline?: boolean; lastSeen?: string };
		direction?: string;
		blockerId?: number;
		userId?: number;
		user?: User;
		lastMessage?: Message;
		conversations?: Array<{
			userId: number;
			user: User;
			lastMessage?: Message;
			messages: Message[];
		}>;
		error?: string;
	};
	timestamp: Date;
}

export interface SendMessageRequest {
	receiverId: number;
	content: string;
	type?: 'text' | 'game_invite' | 'tournament_notification';
	gameInviteId?: string;
}

export interface SendMessageResponse {
	success: boolean;
	message?: Message;
	error?: string;
}

export interface GetMessagesResponse {
	success: boolean;
	messages?: Message[];
	error?: string;
}

export interface ChatState {
	conversations: Map<number, ChatConversation>;
	activeConversationId: number | null;
	isConnected: boolean;
	isLoading: boolean;
	error: string | null;
}
