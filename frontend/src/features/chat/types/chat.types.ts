export interface Message {
	id: string;
	content: string;
	senderId: number;
	receiverId: number;
	type: 'text' | 'game_invite' | 'tournament_notification';
	gameInviteId?: string;
	createdAt: Date;
	updatedAt?: Date;
}

export interface User {
	id: number;
	email: string;
	displayName?: string;
}

export interface ChatConversation {
	userId: number;
	user: User;
	lastMessage?: Message;
	messages: Message[];
}

export interface WebSocketMessage {
	type: 'chat_message' | 'user_status' | 'game_invite' | 'tournament_notification';
	senderId?: number;
	receiverId?: number;
	data: any;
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