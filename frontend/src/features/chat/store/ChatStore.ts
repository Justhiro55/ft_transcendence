import { Store } from '../../../shared/store/Store.js';
import { ChatState, ChatConversation, Message, User, WebSocketMessage } from '../types/index.js';

export class ChatStore extends Store<ChatState> {
	private wsConnection: WebSocket | null = null;
	private reconnectAttempts = 0;
	private maxReconnectAttempts = 5;
	private reconnectDelay = 1000;

	constructor() {
		super({
			conversations: new Map(),
			activeConversationId: null,
			isConnected: false,
			isLoading: false,
			error: null
		});

		// Add test data
		this.initTestData();
	}

	private initTestData(): void {
		const testUsers = [
			{ id: 2, email: 'tanaka@example.com', displayName: '田中' },
			{ id: 3, email: 'sato@example.com', displayName: '佐藤' },
			{ id: 4, email: 'yamada@example.com', displayName: '山田' },
			{ id: 5, email: 'suzuki@example.com', displayName: '鈴木' },
		];

		const conversations = new Map();

		testUsers.forEach((user, index) => {
			const messages = this.generateTestMessages(1, user.id, index);
			const conversation = {
				userId: user.id,
				user: user,
				messages: messages,
				lastMessage: messages[messages.length - 1]
			};
			conversations.set(user.id, conversation);
		});

		this.setState(state => ({
			...state,
			conversations,
			isConnected: true
		}));
	}

	private generateTestMessages(currentUserId: number, otherUserId: number, conversationIndex: number): Message[] {
		const messages: Message[] = [];
		const baseTime = new Date();
		baseTime.setHours(baseTime.getHours() - 2);

		const testMessages = [
			// Conversation 1
			[
				{ content: "hoge!", senderId: otherUserId, time: 0 },
				{ content: "hogehoge", senderId: currentUserId, time: 5 },
				{ content: "hgoehoge？", senderId: otherUserId, time: 10 },
				{ content: "hogehoge！", senderId: currentUserId, time: 15 },
			],
			// Conversation 2
			[
				{ content: "お疲れ様です", senderId: otherUserId, time: 0 },
				{ content: "ありがとうございます", senderId: currentUserId, time: 3 },
				{ content: "また今度話しましょう", senderId: otherUserId, time: 6 },
			],
			// Conversation 3
			[
				{ content: "🎮", senderId: otherUserId, time: 0, type: 'game_invite' },
				{ content: "ゲームしましょう！", senderId: otherUserId, time: 1 },
				{ content: "はい、やりましょう", senderId: currentUserId, time: 5 },
			],
			// Conversation 4
			[
				{ content: "テストメッセージです", senderId: otherUserId, time: 0 },
				{ content: "了解しました", senderId: currentUserId, time: 2 },
			]
		];

		const conversationMessages = testMessages[conversationIndex] || testMessages[0];

		conversationMessages.forEach((msg, index) => {
			const messageTime = new Date(baseTime.getTime() + msg.time * 60000);
			messages.push({
				id: `msg_${otherUserId}_${index}`,
				content: msg.content,
				senderId: msg.senderId,
				receiverId: msg.senderId === currentUserId ? otherUserId : currentUserId,
				type: (msg.type === 'game_invite' || msg.type === 'text' || msg.type === 'tournament_notification') ? msg.type : 'text',
				gameInviteId: msg.type === 'game_invite' ? `invite_${index}` : undefined,
				createdAt: messageTime,
				updatedAt: messageTime
			});
		});

		return messages;
	}

	// WebSocket connection management
	public connectWebSocket(userId: number): void {
		if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
			return;
		}

		const wsUrl = `ws://localhost:3000/ws?userId=${userId}`;
		this.wsConnection = new WebSocket(wsUrl);

		this.wsConnection.onopen = () => {
			console.log('WebSocket connected');
			this.reconnectAttempts = 0;
			this.setState(state => ({
				...state,
				isConnected: true,
				error: null
			}));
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
			case 'user_status':
				this.handleUserStatusUpdate(message.data);
				break;
			case 'game_invite':
				this.handleGameInvite(message.data);
				break;
			case 'tournament_notification':
				this.handleTournamentNotification(message.data);
				break;
		}
	}

	private handleIncomingMessage(messageData: Message): void {
		const senderId = messageData.senderId;
		
		this.setState(state => {
			const conversations = new Map(state.conversations);
			let conversation = conversations.get(senderId);

			if (!conversation) {
				// Create new conversation if it doesn't exist
				conversation = {
					userId: senderId,
					user: { id: senderId, email: `user${senderId}` }, // This should be fetched from user API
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

	private handleUserStatusUpdate(statusData: any): void {
		// オンライン状態管理を削除 - 要件外機能
		console.log('User status update:', statusData);
	}

	private handleGameInvite(inviteData: any): void {
		// Handle game invite notification
		console.log('Game invite received:', inviteData);
		// This could trigger a notification or modal
	}

	private handleTournamentNotification(notificationData: any): void {
		// Handle tournament notification
		console.log('Tournament notification received:', notificationData);
		// This could trigger a notification
	}

	// Conversation management
	public setActiveConversation(userId: number): void {
		this.setState(state => ({
			...state,
			activeConversationId: userId
		}));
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

			// Create new message for local state (frontend-only)
			const currentUserId = this.getCurrentUserId();
			const newMessage = {
				id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
				content,
				senderId: currentUserId,
				receiverId,
				type: 'text' as const,
				createdAt: new Date(),
				updatedAt: new Date()
			};

			// Add message to local state
			this.addMessage(newMessage);

			// Simulate network delay for realistic UX
			await new Promise(resolve => setTimeout(resolve, 100));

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
			this.setState(state => ({ ...state, isLoading: true, error: null }));

			const response = await fetch(`/api/chat/messages/${userId}?limit=${limit}&offset=${offset}`, {
				headers: {
					// Add authorization header when auth is implemented
				}
			});

			const result = await response.json();

			if (result.success && result.messages) {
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

					// Add messages (reverse order since API returns newest first)
					conversation.messages = [...result.messages.reverse(), ...conversation.messages];
					conversations.set(userId, conversation);

					return {
						...state,
						conversations
					};
				});
			} else {
				throw new Error(result.error || 'Failed to load messages');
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

	// Helper methods
	private getCurrentUserId(): number {
		// This should be implemented to get current user ID from auth store
		return 1; // Placeholder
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

}