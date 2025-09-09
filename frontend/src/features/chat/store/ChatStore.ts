import { Store } from '../../../shared/store/Store.js';
import { ChatState, ChatConversation, Message, WebSocketMessage } from '../types/index.js';
import { UserStore } from '../../user/store/UserStore.js';
import { api } from '../../../shared/utils/api.js';

export class ChatStore extends Store<ChatState> {
	private wsConnection: WebSocket | null = null;
	private reconnectAttempts = 0;
	private maxReconnectAttempts = 5;
	private reconnectDelay = 1000;
	private heartbeatInterval: number | null = null;
	private heartbeatTimeout: number | null = null;
	
	// Mock block state management (phase 2 - UI only)
	private blockedStateMap: Record<number, boolean> = {};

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
		
		// Close existing connection if any
		this.disconnectWebSocket();
		
		// Try WebSocket first, fallback to polling if needed
		try {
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
				// Stop polling since WebSocket is working
				this.stopPolling();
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
				console.log('DEBUG: WebSocket disconnected for userId:', userId, 'switching to polling fallback');
				this.setState(state => ({
					...state,
					isConnected: false
				}));
				this.stopHeartbeat();
				
				// Fallback to polling when WebSocket fails
				this.startPolling(userId);
			};

			this.wsConnection.onerror = (error) => {
				console.error('DEBUG: WebSocket error for userId:', userId, error, 'falling back to polling');
				this.setState(state => ({
					...state,
					error: 'WebSocket connection failed, using polling fallback'
				}));
				
				// Close WebSocket and use polling
				this.wsConnection?.close();
				this.wsConnection = null;
				this.startPolling(userId);
			};
		} catch (error) {
			console.error('DEBUG: Failed to create WebSocket, using polling fallback:', error);
			// Fallback to polling
			this.setState(state => ({
				...state,
				isConnected: true,
				error: null
			}));
			this.startPolling(userId);
		}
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
	private lastConversationCheck: number = 0;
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
			// Skip polling if WebSocket is connected and working
			if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
				console.log('DEBUG: Skipping polling, WebSocket is active');
				return;
			}

			// Only reload conversations periodically (every 5th poll cycle)
			// This reduces API calls while still detecting new conversations
			const now = Date.now();
			if (!this.lastConversationCheck || (now - this.lastConversationCheck) > 10000) { // 10 seconds
				await this.loadConversations();
				this.lastConversationCheck = now;
			}
			
			// Then check each existing conversation for new messages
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
			// Use lastMessage timestamp or conversation's lastMessage timestamp, whichever is more recent
			const conversationLastMessage = conversation?.lastMessage;
			let lastTimestamp = new Date(0).toISOString();
			
			if (lastMessage && conversationLastMessage) {
				const lastMsgTime = new Date(lastMessage.createdAt).getTime();
				const convLastMsgTime = new Date(conversationLastMessage.createdAt).getTime();
				lastTimestamp = new Date(Math.max(lastMsgTime, convLastMsgTime)).toISOString();
			} else if (lastMessage) {
				lastTimestamp = new Date(lastMessage.createdAt).toISOString();
			} else if (conversationLastMessage) {
				lastTimestamp = new Date(conversationLastMessage.createdAt).toISOString();
			}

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
					const newMessages = result.messages.filter((msg: any) => {
						// Check against existing messages in the conversation
						const existsInMessages = conversation.messages.some(existingMsg => {
							// Primary check: exact ID match
							if (existingMsg.id === msg.id) {
								return true;
							}
							// Secondary check: same content, sender, receiver (for optimistic updates or duplicates)
							if (existingMsg.content === msg.content && 
								existingMsg.senderId === msg.senderId && 
								existingMsg.receiverId === msg.receiverId) {
								return true; // Duplicate regardless of timestamp differences
							}
							return false;
						});
						
						// Also check against lastMessage to avoid duplicate
						const existsAsLastMessage = conversation.lastMessage && (
							conversation.lastMessage.id === msg.id ||
							(conversation.lastMessage.content === msg.content && 
							 conversation.lastMessage.senderId === msg.senderId && 
							 conversation.lastMessage.receiverId === msg.receiverId)
						);
						
						return !existsInMessages && !existsAsLastMessage;
					});

					if (newMessages.length > 0) {
						// Add new messages
						conversation.messages.push(...newMessages);
						// Deep copy the last message to prevent reference sharing
						const lastMsg = conversation.messages[conversation.messages.length - 1];
						conversation.lastMessage = JSON.parse(JSON.stringify(lastMsg));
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
		const conversationId = partnerId || (actualMessage.senderId === this.getCurrentUserId() ? actualMessage.receiverId : actualMessage.senderId);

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

			// Check for duplicate messages - improved logic
			const isDuplicate = conversation.messages.some(msg => {
				// Primary check: exact ID match
				if (msg.id === actualMessage.id) {
					return true;
				}
				// Secondary check: temporary message that should be replaced
				if (msg.id.startsWith('temp_') && 
					msg.content === actualMessage.content && 
					msg.senderId === actualMessage.senderId && 
					msg.receiverId === actualMessage.receiverId) {
					// This is our optimistic message being confirmed, replace it
					const msgIndex = conversation.messages.indexOf(msg);
					if (msgIndex !== -1) {
						conversation.messages[msgIndex] = actualMessage;
						console.log('DEBUG: Replaced optimistic message with confirmed message:', actualMessage);
					}
					return true; // Don't add as duplicate
				}
				// Tertiary check: same content and timing (for other duplicates)
				if (msg.content === actualMessage.content && 
					msg.senderId === actualMessage.senderId && 
					msg.receiverId === actualMessage.receiverId &&
					Math.abs(new Date(msg.createdAt).getTime() - new Date(actualMessage.createdAt).getTime()) < 5000) {
					return true; // Duplicate within 5 seconds
				}
				return false;
			});

			if (!isDuplicate) {
				// Add message to conversation
				conversation.messages.push(actualMessage);
				console.log('DEBUG: Added new message via WebSocket, conversationId:', conversationId, 'message:', actualMessage);
			}

			// Always update lastMessage with the most recent confirmed message
			conversation.lastMessage = JSON.parse(JSON.stringify(actualMessage));
			conversations.set(conversationId, conversation);
			console.log('DEBUG: Updated conversation, total messages:', conversation.messages.length);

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
			// Deep copy to prevent reference sharing
			conversation.lastMessage = JSON.parse(JSON.stringify(message));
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
			id: `temp_${Date.now()}_${Math.random()}`, // More unique temporary ID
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
			// Deep copy to prevent reference sharing
			conv.lastMessage = JSON.parse(JSON.stringify(tempMessage));
			conversations.set(receiverId, conv);

			return { ...state, conversations };
		});
		
		// Send to backend API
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
		console.log('Message sent successfully:', result);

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
						// Deep copy to prevent reference sharing
						conversation.lastMessage = JSON.parse(JSON.stringify(result.message));
						conversations.set(receiverId, conversation);
						console.log('DEBUG: Replaced temporary message with real message:', result.message);
					}
				}

				return { ...state, conversations };
			});

			// If WebSocket is connected, don't rely on polling for this specific message
			// The message confirmation will come through WebSocket
			console.log('DEBUG: Message sent, WebSocket will handle confirmation');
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

				// Filter out messages that are already in lastMessage to prevent duplication
				console.log(`loadMessages: Before filtering - ${result.messages.length} messages, lastMessage:`, conversation.lastMessage);
				
				const filteredMessages = result.messages.filter((msg: any, index: number) => {
					if (!conversation.lastMessage) {
						console.log(`loadMessages: No lastMessage, keeping message ${index}: ${msg.content}`);
						return true;
					}
					
					const isDuplicate = (
						conversation.lastMessage.id === msg.id ||
						(conversation.lastMessage.content === msg.content && 
						 conversation.lastMessage.senderId === msg.senderId && 
						 conversation.lastMessage.receiverId === msg.receiverId)
					);
					
					console.log(`loadMessages: Message ${index} "${msg.content}" (id: ${msg.id}) - isDuplicate: ${isDuplicate}`);
					
					// Skip if this message is the same as lastMessage
					return !isDuplicate;
				});
				
				console.log(`loadMessages: After filtering - ${filteredMessages.length} messages remaining`);
				
				// Create a completely new conversation object to prevent reference issues
				const updatedConversation = {
					userId: conversation.userId,
					user: { ...conversation.user }, // Shallow copy user object
					messages: [...filteredMessages], // Create new array with filtered messages
					lastMessage: result.messages.length > 0 ? 
						JSON.parse(JSON.stringify(result.messages[result.messages.length - 1])) :
						conversation.lastMessage // Keep existing if no new messages
				};
				
				conversations.set(userId, updatedConversation);

				console.log(`Updated conversation for userId ${userId} with ${filteredMessages.length} filtered messages (${result.messages.length} total from API):`, updatedConversation);
				console.log(`Messages for user ${userId}:`, filteredMessages.map(msg => ({
					id: msg.id,
					senderId: msg.senderId,
					receiverId: msg.receiverId,
					content: msg.content.substring(0, 50)
				})));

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

	// Legacy block function - replaced by API version
	private blockUserLegacy(userId: number): void {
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
					// Keep existing conversations and their messages, but update/add new ones
					const conversations = new Map(state.conversations);

					// Add/update conversations from the API response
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
							// Check if conversation already exists
							const existingConversation = conversations.get(conv.userId);
							
							if (existingConversation) {
								// Update existing conversation, but keep the messages
								console.log(`ChatStore: Updating existing conversation for userId ${conv.userId}`);
								existingConversation.user = user;
								// Update lastMessage if it's newer
								if (conv.lastMessage) {
									const existingLastTime = existingConversation.lastMessage ? 
										new Date(existingConversation.lastMessage.createdAt).getTime() : 0;
									const newLastTime = new Date(conv.lastMessage.createdAt).getTime();
									
									if (newLastTime > existingLastTime) {
										existingConversation.lastMessage = JSON.parse(JSON.stringify(conv.lastMessage));
									}
								}
								conversations.set(conv.userId, existingConversation);
							} else {
								// Create new conversation
								console.log(`ChatStore: Creating NEW conversation for userId ${conv.userId}`);
								const newMessagesArray = [];
								console.log(`ChatStore: Created NEW messages array for userId ${conv.userId}, array reference:`, newMessagesArray);
								
								const conversation = {
									userId: conv.userId,
									user: user,
									messages: newMessagesArray, // 新しい配列インスタンス
									lastMessage: conv.lastMessage ? JSON.parse(JSON.stringify(conv.lastMessage)) : undefined // Deep copyで分離
								};
								
								console.log(`ChatStore: IMMEDIATELY after creating conversation for ${conv.userId}:`, {
									messagesLength: conversation.messages.length,
									lastMessageContent: conversation.lastMessage?.content,
									conversationRef: conversation
								});

								console.log(`ChatStore: Created conversation object:`, conversation);
								conversations.set(conv.userId, conversation);
							}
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

	// Block state management methods (Phase 3 - Real API integration)
	public isUserBlockedMock(userId: number): boolean {
		const isBlocked = this.blockedStateMap[userId] || false;
		console.log(`[ChatStore] isUserBlockedMock(${userId}): ${isBlocked}, blockedStateMap:`, this.blockedStateMap);
		return isBlocked;
	}

	private logBlockAction(action: string, userId: number, prevBlocked: boolean, nextBlocked: boolean, requestId: string, durationMs: number, result: string) {
		console.log(`[ChatStore Block] ${action}`, {
			action,
			userId,
			prevBlocked,
			nextBlocked,
			requestId,
			durationMs,
			result
		});
	}

	public async getBlockState(userId: number): Promise<{ success: boolean; isBlocked: boolean; error?: string }> {
		const requestId = `getBlockState_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
		const startTime = Date.now();
		const currentUserId = this.getCurrentUserId();
		const prevBlocked = this.blockedStateMap[userId] || false;

		if (!currentUserId) {
			console.error('[ChatStore] No current user ID available for block state check');
			return { success: false, isBlocked: false, error: 'No current user' };
		}

		try {
			const result = await api.isUserBlocked(currentUserId, userId);
			const durationMs = Date.now() - startTime;
			
			if (result.success) {
				this.blockedStateMap[userId] = result.isBlocked;
				this.setState(state => ({ ...state }));
				
				this.logBlockAction('GET_BLOCK_STATE', userId, prevBlocked, result.isBlocked, requestId, durationMs, 'SUCCESS');
			} else {
				this.logBlockAction('GET_BLOCK_STATE', userId, prevBlocked, prevBlocked, requestId, durationMs, `ERROR: ${result.error}`);
			}
			
			return result;
		} catch (error) {
			const durationMs = Date.now() - startTime;
			this.logBlockAction('GET_BLOCK_STATE', userId, prevBlocked, prevBlocked, requestId, durationMs, `EXCEPTION: ${error}`);
			return { success: false, isBlocked: false, error: 'Network error' };
		}
	}

	public async blockUser(userId: number): Promise<{ success: boolean; error?: string }> {
		const requestId = `blockUser_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
		const startTime = Date.now();
		const prevBlocked = this.blockedStateMap[userId] || false;

		try {
			const result = await api.blockUser(userId);
			const durationMs = Date.now() - startTime;
			
			if (result.success) {
				// After successful block, refresh block state
				await this.getBlockState(userId);
				this.logBlockAction('BLOCK_USER', userId, prevBlocked, true, requestId, durationMs, 'SUCCESS');
			} else {
				this.logBlockAction('BLOCK_USER', userId, prevBlocked, prevBlocked, requestId, durationMs, `ERROR: ${result.error}`);
			}
			
			return result;
		} catch (error) {
			const durationMs = Date.now() - startTime;
			this.logBlockAction('BLOCK_USER', userId, prevBlocked, prevBlocked, requestId, durationMs, `EXCEPTION: ${error}`);
			return { success: false, error: 'Network error' };
		}
	}

	public async unblockUser(userId: number): Promise<{ success: boolean; error?: string }> {
		const requestId = `unblockUser_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
		const startTime = Date.now();
		const prevBlocked = this.blockedStateMap[userId] || false;

		try {
			const result = await api.unblockUser(userId);
			const durationMs = Date.now() - startTime;
			
			if (result.success) {
				// After successful unblock, refresh block state
				await this.getBlockState(userId);
				this.logBlockAction('UNBLOCK_USER', userId, prevBlocked, false, requestId, durationMs, 'SUCCESS');
			} else {
				this.logBlockAction('UNBLOCK_USER', userId, prevBlocked, prevBlocked, requestId, durationMs, `ERROR: ${result.error}`);
			}
			
			return result;
		} catch (error) {
			const durationMs = Date.now() - startTime;
			this.logBlockAction('UNBLOCK_USER', userId, prevBlocked, prevBlocked, requestId, durationMs, `EXCEPTION: ${error}`);
			return { success: false, error: 'Network error' };
		}
	}

	public async refreshBlockStates(optionalUserIds?: number[]): Promise<{ success: boolean; error?: string }> {
		const requestId = `refreshBlockStates_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
		const startTime = Date.now();

		try {
			let userIds = optionalUserIds;
			if (!userIds) {
				// Get all conversation user IDs
				userIds = this.getAllConversations().map(conv => conv.userId);
			}

			if (userIds.length === 0) {
				console.log('[ChatStore] No users to check block status for');
				return { success: true };
			}

			const result = await api.checkMultipleBlockStatus(userIds);
			const durationMs = Date.now() - startTime;

			if (result.success && result.blockStatuses) {
				// Update block state map
				result.blockStatuses.forEach(status => {
					this.blockedStateMap[status.userId] = status.isBlocked;
				});
				
				// Trigger UI update
				this.setState(state => ({ ...state }));
				
				console.log(`[ChatStore Block] REFRESH_BLOCK_STATES SUCCESS`, {
					requestId,
					durationMs,
					totalUsers: userIds.length,
					blockedCount: result.blockStatuses.filter(s => s.isBlocked).length,
					blockedStateMap: this.blockedStateMap
				});
			} else {
				console.error(`[ChatStore Block] REFRESH_BLOCK_STATES ERROR`, {
					requestId,
					durationMs,
					error: result.error
				});
			}

			return { success: result.success, error: result.error };
		} catch (error) {
			const durationMs = Date.now() - startTime;
			console.error(`[ChatStore Block] REFRESH_BLOCK_STATES EXCEPTION`, {
				requestId,
				durationMs,
				error
			});
			return { success: false, error: 'Network error' };
		}
	}

	// Legacy mock methods for backward compatibility (will be removed)
	public blockUserMock(userId: number): void {
		console.warn('[ChatStore] blockUserMock is deprecated, use blockUser() instead');
		this.blockUser(userId);
	}

	public unblockUserMock(userId: number): void {
		console.warn('[ChatStore] unblockUserMock is deprecated, use unblockUser() instead');
		this.unblockUser(userId);
	}

	public getAllBlockedUsersMock(): number[] {
		return Object.keys(this.blockedStateMap)
			.map(Number)
			.filter(userId => this.blockedStateMap[userId]);
	}

}