import { Store } from '../../../shared/store/Store.js';
import { ChatState, ChatConversation, Message, WebSocketMessage } from '../types/index.js';
import { UserStore } from '../../user/store/UserStore.js';

export class ChatStore extends Store<ChatState> {
	private wsConnection: WebSocket | null = null;
	private reconnectAttempts = 0;
	private maxReconnectAttempts = 5;
	private reconnectDelay = 1000;
	private heartbeatInterval: number | null = null;
	private heartbeatTimeout: number | null = null;

	constructor() {
		super({
			conversations: new Map(),
			activeConversationId: null,
			isConnected: false,
			isLoading: false,
			error: null
		});

	}


	// WebSocket connection management
	public connectWebSocket(userId: number): void {
		if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
			return;
		}

		const wsUrl = `${import.meta.env.VITE_WEBSOCKET_URL}/ws?userId=${userId}`;
		this.wsConnection = new WebSocket(wsUrl);

		this.wsConnection.onopen = () => {
			console.log('WebSocket connected');
			this.reconnectAttempts = 0;
			this.setState(state => ({
				...state,
				isConnected: true,
				error: null
			}));

			this.startHeartbeat();
		};

		this.wsConnection.onmessage = (event) => {
			try {
				const message: WebSocketMessage = JSON.parse(event.data);
				this.handleWebSocketMessage(message);
			} catch (error) {
				console.error('Error parsing WebSocket message:', error);
			}
		};

		this.wsConnection.onclose = () => {
			console.log('WebSocket disconnected');
			this.setState(state => ({
				...state,
				isConnected: false
			}));
			this.stopHeartbeat();
			this.attemptReconnect(userId);
		};

		this.wsConnection.onerror = (error) => {
			console.error('WebSocket error:', error);
			this.setState(state => ({
				...state,
				error: 'Connection error'
			}));
		};
	}

	private attemptReconnect(userId: number): void {
		if (this.reconnectAttempts < this.maxReconnectAttempts) {
			this.reconnectAttempts++;
			setTimeout(() => {
				this.connectWebSocket(userId);
			}, this.reconnectDelay * this.reconnectAttempts);
		}
	}

	public disconnectWebSocket(): void {
		this.stopHeartbeat();
		if (this.wsConnection) {
			this.wsConnection.close();
			this.wsConnection = null;
		}
	}

	private handleWebSocketMessage(message: WebSocketMessage): void {
		switch (message.type) {
			case 'chat_message':
				this.handleIncomingMessage(message.data);
				break;
			case 'game_invite':
				this.handleGameInvite(message.data);
				break;
			case 'tournament_notification':
				this.handleTournamentNotification(message.data);
				break;
			case 'friend_request':
				this.handleFriendRequest(message.data);
				break;
			case 'friend_request_accepted':
				this.handleFriendRequestAccepted(message.data);
				break;
			case 'friend_removed':
				this.handleFriendRemoved(message.data);
				break;
			case 'user_blocked':
				this.handleUserBlocked(message.data);
				break;
			case 'user_typing':
				this.handleUserTyping(message.data);
				break;
			case 'user_status':
				this.handleUserStatusChange(message.data);
				break;
			case 'pong':
				// Clear heartbeat timeout on pong response
				if (this.heartbeatTimeout) {
					clearTimeout(this.heartbeatTimeout);
					this.heartbeatTimeout = null;
				}
				console.log('Received pong from server');
				break;
		}
	}

	private handleIncomingMessage(messageData: Message): void {
		const senderId = messageData.senderId;

		this.setState(state => {
			const conversations = new Map(state.conversations);
			let conversation = conversations.get(senderId);

			if (!conversation) {
				conversation = {
					userId: senderId,
					user: { id: senderId, email: `user${senderId}` },
					messages: []
				};
			}

			// Add message to conversation
			conversation.messages.push(messageData);
			conversation.lastMessage = messageData;

			conversations.set(senderId, conversation);

			return {
				...state,
				conversations
			};
		});
	}

	private handleGameInvite(inviteData: any): void {
		console.log('Game invite received:', inviteData);
	}

	private handleTournamentNotification(notificationData: any): void {
		console.log('Tournament notification received:', notificationData);
	}

	private handleFriendRequest(data: any): void {
		console.log('Friend request received:', data);
		// TODO: Show notification to user
	}

	private handleFriendRequestAccepted(data: any): void {
		console.log('Friend request accepted:', data);
		// TODO: Show notification to user
	}

	private handleFriendRemoved(data: any): void {
		console.log('Friend removed:', data);
		// TODO: Update friends list
	}

	private handleUserBlocked(data: any): void {
		console.log('User blocked you:', data);
		// TODO: Remove conversations with blocked user
		this.blockUser(data.blockerId);
	}

	private handleUserTyping(data: any): void {
		console.log('User typing:', data);
		// TODO: Show typing indicator
	}

	private handleUserStatusChange(data: any): void {
		console.log('User status changed:', data);
		// TODO: Update user online status in friends list
	}

	private startHeartbeat(): void {
		this.heartbeatInterval = window.setInterval(() => {
			if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
				this.wsConnection.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
				
				// Set timeout for pong response
				this.heartbeatTimeout = window.setTimeout(() => {
					console.warn('No pong received, connection may be dead');
					this.wsConnection?.close();
				}, 5000);
			}
		}, 30000); // Send ping every 30 seconds
	}

	private stopHeartbeat(): void {
		if (this.heartbeatInterval) {
			clearInterval(this.heartbeatInterval);
			this.heartbeatInterval = null;
		}
		if (this.heartbeatTimeout) {
			clearTimeout(this.heartbeatTimeout);
			this.heartbeatTimeout = null;
		}
	}

	// Conversation management
	public setActiveConversation(userId: number): void {
		this.setState(state => ({
			...state,
			activeConversationId: userId
		}));
		
		// Load message history for this conversation
		this.loadMessages(userId);
	}

	public addMessage(message: Message): void {
		this.setState(state => {
			const conversations = new Map(state.conversations);
			const targetUserId = message.senderId === this.getCurrentUserId() ? message.receiverId : message.senderId;
			let conversation = conversations.get(targetUserId);

			if (!conversation) {
				conversation = {
					userId: targetUserId,
					user: { id: targetUserId, email: `user${targetUserId}` },
					messages: []
				};
			}

			conversation.messages.push(message);
			conversation.lastMessage = message;
			conversations.set(targetUserId, conversation);

			return {
				...state,
				conversations
			};
		});
	}

	public async sendMessage(receiverId: number, content: string): Promise<void> {
	try {
		this.setState(state => ({ ...state, isLoading: true, error: null }));

		const token = UserStore.getToken();
		console.log('Token for sendMessage:', token ? `exists (${token.substring(0, 50)}...)` : 'null');
		if (!token) {
			throw new Error('Authentication required');
		}
		
		// Send to backend API - no local optimistic update
		const response = await fetch(`${import.meta.env.VITE_API_URL}/livechat/api/chat/messages`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${token}`
			},
			body: JSON.stringify({
				receiverId,
				content,
				type: 'text'
			})
		});

		if (!response.ok) {
			throw new Error(`Failed to send message: ${response.status}`);
		}

		const result = await response.json();
		console.log('Message sent successfully, waiting for WebSocket confirmation:', result);

		// Message will be added via WebSocket handleIncomingMessage when server echoes it back

	} catch (error) {
		console.error('Error sending message:', error);
		this.setState(state => ({
			...state,
			error: error instanceof Error ? error.message : 'Failed to send message'
		}));
	} finally {
		this.setState(state => ({ ...state, isLoading: false }));
	}
}

	public async loadMessages(userId: number, limit = 50, offset = 0): Promise<void> {
	try {
		console.log(`Loading messages for user ${userId}`);
		this.setState(state => ({ ...state, isLoading: true, error: null }));

		const token = UserStore.getToken();
		if (!token) {
			throw new Error('Authentication required');
		}

		const url = `${import.meta.env.VITE_API_URL}/livechat/api/chat/messages/${userId}?limit=${limit}&offset=${offset}`;
		console.log('Fetching messages from:', url);

		const response = await fetch(url, {
			headers: {
				'Authorization': `Bearer ${token}`
			}
		});

		console.log('Messages response status:', response.status);

		if (!response.ok) {
			const errorText = await response.text();
			console.log('Messages error response:', errorText);
			throw new Error(`Failed to load messages: ${response.status} - ${errorText}`);
		}

		const result = await response.json();
		console.log('Loaded messages result:', result);

		if (result.success && Array.isArray(result.messages)) {
			this.setState(state => {
				const conversations = new Map(state.conversations);
				let conversation = conversations.get(userId);

				if (!conversation) {
					conversation = {
						userId,
						user: { id: userId, email: `user${userId}` },
						messages: []
					};
				}

				// Set all messages (API returns them in order)
				conversation.messages = result.messages;
				conversation.lastMessage = result.messages.length > 0 ? result.messages[result.messages.length - 1] : undefined;
				conversations.set(userId, conversation);

				console.log('Updated conversation with', result.messages.length, 'messages:', conversation);

				return {
					...state,
					conversations
				};
			});
		} else {
			console.log('No messages returned or API failed:', result);
		}

	} catch (error) {
		console.error('Error loading messages:', error);
		this.setState(state => ({
			...state,
			error: error instanceof Error ? error.message : 'Failed to load messages'
		}));
	} finally {
		this.setState(state => ({ ...state, isLoading: false }));
	}
}

	// Block function
	public blockUser(userId: number): void {
		this.setState(state => {
			const conversations = new Map(state.conversations);

			conversations.delete(userId);

			const activeConversationId = state.activeConversationId === userId ? null : state.activeConversationId;

			return {
				...state,
				conversations,
				activeConversationId
			};
		});
	}

	// Load existing conversations from backend
	public async loadConversations(): Promise<void> {
		try {
			console.log('ChatStore: Starting loadConversations...');
			this.setState(state => ({ ...state, isLoading: true, error: null }));

			const token = UserStore.getToken();
			if (!token) {
				throw new Error('Authentication required');
			}

			console.log('ChatStore: Fetching conversations from API...');
			const response = await fetch(`${import.meta.env.VITE_API_URL}/livechat/api/chat/conversations`, {
				headers: {
					'Authorization': `Bearer ${token}`
				}
			});

			console.log('ChatStore: API response status:', response.status);

			if (!response.ok) {
				throw new Error(`Failed to load conversations: ${response.status}`);
			}

			const result = await response.json();
			console.log('ChatStore: API response result:', result);

			if (result.success && result.conversations) {
				console.log('ChatStore: Processing', result.conversations.length, 'conversations');
				this.setState(state => {
					const conversations = new Map(state.conversations);

					// Add loaded conversations
					result.conversations.forEach((conv: any, index: number) => {
						console.log(`ChatStore: Processing conversation ${index + 1}:`, conv);
						
						const conversation = {
							userId: conv.userId,
							user: conv.user,
							messages: conv.lastMessage ? [conv.lastMessage] : []
						};
						
						if (conv.lastMessage) {
							conversation.lastMessage = conv.lastMessage;
						}

						conversations.set(conv.userId, conversation);
					});

					console.log('ChatStore: Total conversations in store:', conversations.size);
					return {
						...state,
						conversations
					};
				});
			} else {
				console.log('ChatStore: No conversations returned or API failed:', result);
			}

		} catch (error) {
			console.error('Error loading conversations:', error);
			this.setState(state => ({
				...state,
				error: error instanceof Error ? error.message : 'Failed to load conversations'
			}));
		} finally {
			this.setState(state => ({ ...state, isLoading: false }));
		}
	}

	// Start new conversation
	public startNewConversation(user: any): void {
		this.setState(state => {
			const conversations = new Map(state.conversations);
			
			// Check if conversation already exists
			if (conversations.has(user.id)) {
				// If conversation exists, just activate it
				return {
					...state,
					activeConversationId: user.id
				};
			}

			// Create new conversation
			const newConversation = {
				userId: user.id,
				user: user,
				messages: []
			};

			conversations.set(user.id, newConversation);

			return {
				...state,
				conversations,
				activeConversationId: user.id
			};
		});
		
		// Load message history for this conversation
		this.loadMessages(user.id);
	}

	// Helper methods
	public getCurrentUserId(): number {
		try {
			const token = UserStore.getToken();
			if (!token) return 0;
			
			// Decode JWT to get user ID
			const payload = JSON.parse(atob(token.split('.')[1]));
			return payload.id || 0;
		} catch (error) {
			console.error('Error getting current user ID:', error);
			return 0;
		}
	}

	public getActiveConversation(): ChatConversation | null {
		const state = this.getState();
		if (!state.activeConversationId) return null;
		return state.conversations.get(state.activeConversationId) || null;
	}

	public getAllConversations(): ChatConversation[] {
		const state = this.getState();
		return Array.from(state.conversations.values())
			.sort((a, b) => {
				const aTime = a.lastMessage?.createdAt || new Date(0);
				const bTime = b.lastMessage?.createdAt || new Date(0);
				return new Date(bTime).getTime() - new Date(aTime).getTime();
			});
	}

	// Typing indicator methods
	public startTyping(receiverId: number): void {
		if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
			this.wsConnection.send(JSON.stringify({
				type: 'typing_start',
				data: { receiverId }
			}));
		}
	}

	public stopTyping(receiverId: number): void {
		if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
			this.wsConnection.send(JSON.stringify({
				type: 'typing_stop',
				data: { receiverId }
			}));
		}
	}

	// Block user via API
	public async blockUserAPI(blockedId: number): Promise<boolean> {
		try {
			const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/chat/block`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${UserStore.getToken()}`
				},
				body: JSON.stringify({ blockedId })
			});

			const result = await response.json();

			if (result.success) {
				this.blockUser(blockedId);
				return true;
			} else {
				throw new Error(result.error || 'Failed to block user');
			}
		} catch (error) {
			console.error('Error blocking user:', error);
			return false;
		}
	}

	public async unblockUserAPI(blockedId: number): Promise<boolean> {
		try {
			const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/chat/unblock`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${UserStore.getToken()}`
				},
				body: JSON.stringify({ blockedId })
			});

			const result = await response.json();

			if (result.success) {
				// Re-enable conversation with unblocked user
				return true;
			} else {
				throw new Error(result.error || 'Failed to unblock user');
			}
		} catch (error) {
			console.error('Error unblocking user:', error);
			return false;
		}
	}

	public async sendGameInvite(inviteeId: number): Promise<boolean> {
		try {
			const response = await fetch(`${import.meta.env.VITE_API_URL}/livechat/api/chat/game-invite`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${UserStore.getToken()}`
				},
				body: JSON.stringify({ inviteeId })
			});

			const result = await response.json();

			if (result.success) {
				return true;
			} else {
				throw new Error(result.error || 'Failed to send game invite');
			}
		} catch (error) {
			console.error('Error sending game invite:', error);
			return false;
		}
	}

}