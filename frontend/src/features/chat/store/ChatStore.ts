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
		console.log('DEBUG: Starting real-time messaging for userId:', userId);
		
		// For now, use polling instead of WebSocket due to HTTP/2 compatibility issues
		this.setState(state => ({
			...state,
			isConnected: true,
			error: null
		}));
		
		// Start polling for new messages every 2 seconds
		this.startPolling(userId);
		
		// Uncomment when WebSocket is fixed
		/*
		if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
			return;
		}

		const wsUrl = `${import.meta.env.VITE_WEBSOCKET_URL}/ws?userId=${userId}`;
		console.log('DEBUG: Connecting to WebSocket:', wsUrl, 'for userId:', userId);
		this.wsConnection = new WebSocket(wsUrl);

		this.wsConnection.onopen = () => {
			console.log('DEBUG: WebSocket connected successfully for userId:', userId);
			this.reconnectAttempts = 0;
			this.setState(state => ({
				...state,
				isConnected: true,
				error: null
			}));

			this.startHeartbeat();
		};

		this.wsConnection.onmessage = (event) => {
			console.log('DEBUG: WebSocket message received:', event.data);
			try {
				const message: WebSocketMessage = JSON.parse(event.data);
				console.log('DEBUG: Parsed WebSocket message:', message);
				this.handleWebSocketMessage(message);
			} catch (error) {
				console.error('Error parsing WebSocket message:', error, 'Raw data:', event.data);
			}
		};

		this.wsConnection.onclose = () => {
			console.log('DEBUG: WebSocket disconnected for userId:', userId);
			this.setState(state => ({
				...state,
				isConnected: false
			}));
			this.stopHeartbeat();
			this.attemptReconnect(userId);
		};

		this.wsConnection.onerror = (error) => {
			console.error('DEBUG: WebSocket error for userId:', userId, error);
			this.setState(state => ({
				...state,
				error: 'Connection error'
			}));
		};
		*/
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
		this.stopPolling();
		
		if (this.wsConnection) {
			this.wsConnection.close();
			this.wsConnection = null;
		}
		
		console.log('DEBUG: Disconnected real-time messaging (polling stopped)');
	}

	private handleWebSocketMessage(message: WebSocketMessage): void {
		console.log('DEBUG: handleWebSocketMessage called with type:', message.type, 'data:', message.data);
		
		switch (message.type) {
			case 'chat_message':
				console.log('DEBUG: Processing chat_message via WebSocket');
				this.handleIncomingMessage(message.data);
				break;
			case 'chat_message_sent':
				console.log('DEBUG: Processing chat_message_sent via WebSocket');
				this.handleIncomingMessage(message.data);
				break;
			case 'chat_message_received':
				console.log('DEBUG: Processing chat_message_received via WebSocket');
				this.handleIncomingMessage(message.data);
				break;
			case 'game_invite':
				console.log('DEBUG: Processing game_invite via WebSocket');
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
			default:
				console.log('DEBUG: Unknown WebSocket message type:', message.type, 'data:', message.data);
				break;
		}
	}

	// Polling functionality as temporary WebSocket replacement
	private pollingInterval: number | null = null;
	private lastMessageCheck: { [conversationId: number]: string } = {};
	// User information cache to avoid repeated API calls
	private userCache = new Map<number, any>();

	private async fetchUserInfo(userId: number): Promise<any | null> {
		// Check cache first
		if (this.userCache.has(userId)) {
			return this.userCache.get(userId);
		}

		try {
			const { api } = await import('../../../shared/utils/api.js');
			const userInfo = await api.getUserById(userId);
			
			if (userInfo) {
				// Cache the user info
				this.userCache.set(userId, userInfo);
				return userInfo;
			}
		} catch (error) {
			console.error('Error fetching user info for userId:', userId, error);
		}

		return null;
	}

	private startPolling(userId: number): void {
		console.log('DEBUG: Starting message polling for userId:', userId);
		
		// Stop any existing polling
		this.stopPolling();
		
		// Poll every 2 seconds
		this.pollingInterval = window.setInterval(() => {
			this.pollForNewMessages();
		}, 2000);
	}

	private stopPolling(): void {
		if (this.pollingInterval) {
			clearInterval(this.pollingInterval);
			this.pollingInterval = null;
		}
	}

	private async pollForNewMessages(): Promise<void> {
		try {
			const conversations = this.getAllConversations();
			
			// Check each conversation for new messages
			for (const conversation of conversations) {
				await this.checkForNewMessagesInConversation(conversation.userId);
			}
		} catch (error) {
			console.error('Error polling for new messages:', error);
		}
	}

	private async checkForNewMessagesInConversation(userId: number): Promise<void> {
		try {
			const token = UserStore.getToken();
			if (!token) return;

			// Get the latest message timestamp for this conversation
			const conversation = this.getState().conversations.get(userId);
			const lastMessage = conversation?.messages[conversation.messages.length - 1];
			const lastTimestamp = lastMessage ? new Date(lastMessage.createdAt).toISOString() : new Date(0).toISOString();

			// Check for messages newer than the last known message
			const chatApiUrl = import.meta.env.VITE_CHAT_API_URL || `${import.meta.env.VITE_API_URL.replace('3030', '3050')}`;
			const url = `${chatApiUrl}/livechat/api/chat/messages/${userId}?limit=10&since=${encodeURIComponent(lastTimestamp)}`;
			
			const response = await fetch(url, {
				headers: {
					'Authorization': `Bearer ${token}`
				}
			});

			if (!response.ok) return;

			const result = await response.json();
			
			if (result.success && Array.isArray(result.messages) && result.messages.length > 0) {
				console.log('DEBUG: Found new messages via polling:', result.messages.length);
				
				// Add new messages to the conversation
				this.setState(state => {
					const conversations = new Map(state.conversations);
					let conversation = conversations.get(userId);

					if (!conversation) {
						// Skip creating conversation if we can't find real user info
						console.warn('DEBUG: Skipping message for non-existent conversation with user:', userId);
						return state;
					}

					// Filter out messages we already have (avoid duplicates)
					// Check by ID first, then by content and timestamp for optimistic updates
					const newMessages = result.messages.filter((msg: any) => {
						return !conversation.messages.some(existingMsg => {
							// Check by ID first
							if (existingMsg.id === msg.id) {
								return true;
							}
							// Check by content and timestamp (for optimistic updates with different IDs)
							if (existingMsg.content === msg.content && 
								existingMsg.senderId === msg.senderId && 
								existingMsg.receiverId === msg.receiverId) {
								// Check if timestamps are within 5 seconds (account for optimistic updates)
								const timeDiff = Math.abs(new Date(existingMsg.createdAt).getTime() - new Date(msg.createdAt).getTime());
								if (timeDiff < 5000) {
									return true;
								}
							}
							return false;
						});
					});

					if (newMessages.length > 0) {
						// Add new messages
						conversation.messages.push(...newMessages);
						conversation.lastMessage = conversation.messages[conversation.messages.length - 1];
						conversations.set(userId, conversation);

						console.log('DEBUG: Added', newMessages.length, 'new messages via polling to conversation with user', userId);
					}

					return { ...state, conversations };
				});
			}
		} catch (error) {
			console.error('Error checking for new messages in conversation:', userId, error);
		}
	}

	private async handleIncomingMessage(messageData: any): Promise<void> {
		console.log('DEBUG: handleIncomingMessage received full data:', messageData);
		
		// Extract the actual message and partner info from WebSocket data
		const actualMessage = messageData.message || messageData;
		const partnerId = messageData.partnerId;
		const partnerInfo = messageData.partnerInfo || messageData.conversationWith;
		const direction = messageData.direction;
		
		console.log('DEBUG: Extracted - partnerId:', partnerId, 'partnerInfo:', partnerInfo, 'direction:', direction);
		
		// Use the partner ID to identify which conversation this message belongs to
		const conversationId = partnerId || actualMessage.senderId;

		// Get real user info if we don't have partnerInfo
		let userInfo = null;
		if (partnerInfo && partnerInfo.email) {
			userInfo = {
				id: conversationId,
				email: partnerInfo.email,
				displayName: partnerInfo.displayName || partnerInfo.email
			};
		} else {
			// Fetch real user info from API
			userInfo = await this.fetchUserInfo(conversationId);
			if (!userInfo) {
				console.warn('DEBUG: Could not fetch user info for userId:', conversationId, 'skipping message');
				return;
			}
		}

		this.setState(state => {
			const conversations = new Map(state.conversations);
			let conversation = conversations.get(conversationId);

			if (!conversation) {
				console.log('DEBUG: Creating new conversation with userInfo:', userInfo);
				
				conversation = {
					userId: conversationId,
					user: userInfo,
					messages: []
				};
			} else {
				// Update existing conversation with better user info if available
				if (userInfo && userInfo.email) {
					conversation.user = {
						id: conversationId,
						email: userInfo.email,
						displayName: userInfo.displayName || userInfo.email
					};
					console.log('DEBUG: Updated conversation with better userInfo:', conversation.user);
				}
			}

			// Check for duplicate messages to prevent adding the same message twice
			const isDuplicate = conversation.messages.some(msg => 
				msg.id === actualMessage.id || 
				(msg.content === actualMessage.content && 
				 Math.abs(new Date(msg.createdAt).getTime() - new Date(actualMessage.createdAt).getTime()) < 1000)
			);

			if (!isDuplicate) {
				// Add message to conversation
				conversation.messages.push(actualMessage);
				conversation.lastMessage = actualMessage;

				conversations.set(conversationId, conversation);

				console.log('DEBUG: Added new message, conversationId:', conversationId, 'message:', actualMessage);
				console.log('DEBUG: Total messages in conversation:', conversation.messages.length);
			} else {
				console.log('DEBUG: Duplicate message detected, skipping:', actualMessage);
			}

			return {
				...state,
				conversations
			};
		});

		// Force UI update for the active conversation
		const currentState = this.getState();
		if (currentState.activeConversationId === conversationId) {
			console.log('DEBUG: Message received for active conversation, triggering UI update');
			// Trigger an additional state update to ensure UI refreshes
			setTimeout(() => {
				this.setState(state => ({ ...state }));
			}, 0);
		}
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

	public async addMessage(message: Message): Promise<void> {
		const targetUserId = message.senderId === this.getCurrentUserId() ? message.receiverId : message.senderId;
		
		this.setState(state => {
			const conversations = new Map(state.conversations);
			let conversation = conversations.get(targetUserId);

			if (!conversation) {
				// Skip adding message if conversation doesn't exist
				// Messages should only be added to existing conversations with real user info
				console.warn('DEBUG: Skipping addMessage for non-existent conversation with user:', targetUserId);
				return state;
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
		const currentUserId = this.getCurrentUserId();
		
		// Create temporary message for optimistic update
		const tempMessage = {
			id: Date.now().toString(), // Temporary ID
			senderId: currentUserId,
			receiverId: receiverId,
			content: content,
			type: 'text',
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString()
		};

	try {
		this.setState(state => ({ ...state, isLoading: true, error: null }));

		const token = UserStore.getToken();
		console.log('Token for sendMessage:', token ? `exists (${token.substring(0, 50)}...)` : 'null');
		if (!token) {
			throw new Error('Authentication required');
		}

		// Get or create conversation with real user info
		let conversation = this.getState().conversations.get(receiverId);
		if (!conversation) {
			// Try to fetch real user info for the receiver
			const userInfo = await this.fetchUserInfo(receiverId);
			if (!userInfo) {
				throw new Error('Cannot send message: recipient user not found');
			}
			
			conversation = {
				userId: receiverId,
				user: userInfo,
				messages: []
			};
		}

		// Optimistic update: Add message immediately to UI
		console.log('DEBUG: Adding optimistic message to UI:', tempMessage);
		this.setState(state => {
			const conversations = new Map(state.conversations);
			let conv = conversations.get(receiverId);
			
			if (!conv) {
				// Use the conversation we created above
				conv = conversation!;
			}

			// Add the optimistic message
			conv.messages.push(tempMessage);
			conv.lastMessage = tempMessage;
			conversations.set(receiverId, conv);

			return { ...state, conversations };
		});
		
		// Send to backend API - no local optimistic update
		const chatApiUrl = import.meta.env.VITE_CHAT_API_URL || `${import.meta.env.VITE_API_URL.replace('3030', '3050')}`;
		const response = await fetch(`${chatApiUrl}/livechat/api/chat/messages`, {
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
		console.log('Message sent successfully, backend will send WebSocket confirmation:', result);

		// Replace the temporary message with the real message from server
		if (result.success && result.message) {
			this.setState(state => {
				const conversations = new Map(state.conversations);
				const conversation = conversations.get(receiverId);
				
				if (conversation) {
					// Find and replace the temporary message with the real one
					const tempMessageIndex = conversation.messages.findIndex(msg => msg.id === tempMessage.id);
					if (tempMessageIndex !== -1) {
						conversation.messages[tempMessageIndex] = result.message;
						conversation.lastMessage = result.message;
						conversations.set(receiverId, conversation);
						console.log('DEBUG: Replaced temporary message with real message:', result.message);
					}
				}

				return { ...state, conversations };
			});
		}

	} catch (error) {
		console.error('Error sending message:', error);
		
		// Remove the optimistic message on error
		this.setState(state => {
			const conversations = new Map(state.conversations);
			const conversation = conversations.get(receiverId);
			
			if (conversation) {
				// Remove the failed optimistic message
				conversation.messages = conversation.messages.filter(msg => msg.id !== tempMessage.id);
				conversation.lastMessage = conversation.messages.length > 0 
					? conversation.messages[conversation.messages.length - 1] 
					: undefined;
				conversations.set(receiverId, conversation);
			}

			return {
				...state,
				conversations,
				error: error instanceof Error ? error.message : 'Failed to send message'
			};
		});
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

		const chatApiUrl = import.meta.env.VITE_CHAT_API_URL || `${import.meta.env.VITE_API_URL.replace('3030', '3050')}`;
		const url = `${chatApiUrl}/livechat/api/chat/messages/${userId}?limit=${limit}&offset=${offset}`;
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
					// Skip creating conversation if we don't have real user info
					// Only load messages for existing conversations
					console.warn('DEBUG: Skipping loadMessages for non-existent conversation with user:', userId);
					return state;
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
			const chatApiUrl = import.meta.env.VITE_CHAT_API_URL || `${import.meta.env.VITE_API_URL.replace('3030', '3050')}`;
			const response = await fetch(`${chatApiUrl}/livechat/api/chat/conversations`, {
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
			console.log('ChatStore: Detailed conversations:', JSON.stringify(result.conversations, null, 2));

			if (result.success && result.conversations) {
				console.log('ChatStore: Processing', result.conversations.length, 'conversations');
				this.setState(state => {
					const conversations = new Map(state.conversations);

					// Add loaded conversations
					result.conversations.forEach((conv: any, index: number) => {
						console.log(`ChatStore: Processing conversation ${index + 1}:`, conv);
						console.log(`ChatStore: - userId: ${conv.userId}`);
						console.log(`ChatStore: - user email: ${conv.user?.email}`);
						console.log(`ChatStore: - lastMessage: ${conv.lastMessage?.content}`);
						console.log(`ChatStore: - lastMessage senderId: ${conv.lastMessage?.senderId}`);
						console.log(`ChatStore: - lastMessage receiverId: ${conv.lastMessage?.receiverId}`);
						
						// Only filter out conversations with obviously fake user data
						// Allow real users through even if we can't fetch their full info
						const user = conv.user;
						if (user && user.email && !user.email.startsWith('user') && !user.displayName?.startsWith('user')) {
							const conversation = {
								userId: conv.userId,
								user: user,
								messages: conv.lastMessage ? [conv.lastMessage] : []
							};
							
							if (conv.lastMessage) {
								conversation.lastMessage = conv.lastMessage;
							}

							console.log(`ChatStore: Created conversation object:`, conversation);
							conversations.set(conv.userId, conversation);
						} else {
							console.log(`ChatStore: Skipping fake user conversation:`, user);
						}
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
			const response = await fetch(`${import.meta.env.VITE_API_URL}/livechat/api/chat/block`, {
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
			const response = await fetch(`${import.meta.env.VITE_API_URL}/livechat/api/chat/unblock`, {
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
			const chatApiUrl = import.meta.env.VITE_CHAT_API_URL || `${import.meta.env.VITE_API_URL.replace('3030', '3050')}`;
			const response = await fetch(`${chatApiUrl}/livechat/api/chat/game-invite`, {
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