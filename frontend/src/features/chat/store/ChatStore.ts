import { Store } from '../../../shared/store/Store.js';
import {
  ChatState,
  ChatConversation,
  Message,
  WebSocketMessage,
  User,
} from '../types/index.js';
import { UserStore } from '../../user/store/UserStore.js';
import { api } from '../../../shared/utils/api.js';
import { HtmlUtils } from '../../../shared/utils/htmlUtils.js';

export class ChatStore extends Store<ChatState> {
  private wsConnection: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private heartbeatInterval: number | null = null;
  private heartbeatTimeout: number | null = null;
  private requireConnect: boolean = false;

  // Mock block state management (phase 2 - UI only)
  private blockedStateMap: Record<number, boolean> = {};

  constructor() {
    super({
      conversations: new Map(),
      activeConversationId: null,
      isConnected: false,
      isLoading: false,
      error: null,
    });
  }

  // WebSocket connection management
  public connectWebSocket(userId: number): void {
    this.requireConnect = true;

    if (
      this.wsConnection &&
      (this.wsConnection.readyState === WebSocket.OPEN ||
        this.wsConnection.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    // JWTトークンを取得
    const token = UserStore.getToken();
    if (!token) {
      console.error('No JWT token available for WebSocket connection');
      this.setState(state => ({
        ...state,
        error: 'Authentication required for chat',
      }));
      return;
    }

    // URLパラメータでJWTトークンを送信
    const wsUrl = `${import.meta.env.VITE_LIVECHAT_WEBSOCKET_URL}/ws?userId=${userId}&token=${encodeURIComponent(token)}`;
    this.wsConnection = new WebSocket(wsUrl);
    console.log('connected:', this.wsConnection);

    this.wsConnection.onopen = () => {
      this.reconnectAttempts = 0;
      this.setState(state => ({
        ...state,
        isConnected: true,
        error: null,
      }));

      this.startHeartbeat();
    };

    this.wsConnection.onmessage = event => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        this.handleWebSocketMessage(message);
      } catch (error) {
        console.error(
          'Error parsing WebSocket message:',
          error,
          'Raw data:',
          event.data
        );
      }
    };

    this.wsConnection.onclose = () => {
      this.setState(state => ({
        ...state,
        isConnected: false,
      }));
      this.stopHeartbeat();
      this.attemptReconnect(userId);
    };

    this.wsConnection.onerror = error => {
      console.error('WebSocket error:', error);
      this.setState(state => ({
        ...state,
        error: 'Connection error',
      }));
    };
  }

  private attemptReconnect(userId: number): void {
    if (this.requireConnect === false) {
      return;
    }
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        this.connectWebSocket(userId);
      }, this.reconnectDelay * this.reconnectAttempts);
    }
  }

  public disconnectWebSocket(): void {
    this.stopHeartbeat();
    this.requireConnect = false;

    if (this.wsConnection) {
      this.wsConnection.close();
      this.wsConnection = null;
    }

    this.setState(state => ({
      ...state,
      isConnected: false,
    }));
  }

  private handleWebSocketMessage(message: WebSocketMessage): void {
    switch (message.type) {
      case 'chat_message':
      case 'chat_message_received':
        const currentUserId = this.getCurrentUserId();
        if (message.data?.message?.senderId !== currentUserId) {
          this.handleIncomingMessage(message.data);
        }
        break;
      case 'chat_message_sent':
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
        break;
      default:
        break;
    }
  }

  // Polling functionality as temporary WebSocket replacement
  private pollingInterval: number | null = null;
  private lastMessageCheck: { [conversationId: number]: string } = {};
  // User information cache to avoid repeated API calls
  private userCache = new Map<number, User>();

  private async fetchUserInfo(userId: number): Promise<User | null> {
    // Check cache first
    if (this.userCache.has(userId)) {
      return this.userCache.get(userId) || null;
    }

    try {
      const { api } = await import('../../../shared/utils/api.js');
      const userInfo = await api.getUserById(userId);

      if (userInfo && typeof userInfo.id === 'number' && userInfo.email) {
        const normalizedUser: User = {
          id: userInfo.id,
          email: userInfo.email,
          displayName: userInfo.displayName || userInfo.email,
          avatar: userInfo.avatar || undefined,
          isOnline: userInfo.isOnline,
          lastSeen: userInfo.lastSeen,
        };
        // Cache the user info
        this.userCache.set(userId, normalizedUser);
        return normalizedUser;
      }
    } catch (error) {
      console.error('Error fetching user info for userId:', userId, error);
    }

    return null;
  }

  private startPolling(userId: number): void {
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

  private async checkForNewMessagesInConversation(
    userId: number
  ): Promise<void> {
    try {
      const token = UserStore.getToken();
      if (!token) return;

      // Get all messages for this conversation (API doesn't support 'since' parameter)
      const url = `/livechat/api/chat/messages/${userId}?limit=200`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return;

      const result = await response.json();

      if (result.success && Array.isArray(result.messages)) {
        // Update conversation with all messages from database (complete refresh)
        this.setState(state => {
          const conversations = new Map(state.conversations);
          let conversation = conversations.get(userId);

          if (!conversation) {
            // Skip creating conversation if we can't find real user info
            console.warn(
              'DEBUG: Skipping message for non-existent conversation with user:',
              userId
            );
            return state;
          }

          // Replace all messages with the complete set from database
          conversation.messages = [...result.messages];

          // Update lastMessage
          if (result.messages.length > 0) {
            conversation.lastMessage = JSON.parse(
              JSON.stringify(result.messages[result.messages.length - 1])
            );
          }

          conversations.set(userId, conversation);

          return { ...state, conversations };
        });
      }
    } catch (error) {
      console.error(
        'Error checking for new messages in conversation:',
        userId,
        error
      );
    }
  }

  private async handleIncomingMessage(messageData: any): Promise<void> {
    // Extract the actual message and partner info from WebSocket data
    const actualMessage = messageData.message || messageData;
    const partnerId = messageData.partnerId;
    const partnerInfo = messageData.partnerInfo || messageData.conversationWith;
    const direction = messageData.direction;

    // Use the partner ID to identify which conversation this message belongs to
    const conversationId = partnerId || actualMessage.senderId;

    // Prefer cached/fetched user info, but enrich with partner data when available
    let userInfo = await this.fetchUserInfo(conversationId);

    if (partnerInfo && partnerInfo.email) {
      const partnerUser: User = {
        id: conversationId,
        email: partnerInfo.email,
        displayName: partnerInfo.displayName || partnerInfo.email,
        avatar: partnerInfo.avatar,
        isOnline: partnerInfo.isOnline,
        lastSeen: partnerInfo.lastSeen,
      };

      if (!userInfo) {
        userInfo = partnerUser;
      } else {
        userInfo = {
          ...userInfo,
          ...partnerUser,
          displayName:
            partnerUser.displayName || userInfo.displayName || userInfo.email,
          avatar: partnerUser.avatar ?? userInfo.avatar,
          isOnline: partnerUser.isOnline ?? userInfo.isOnline,
          lastSeen: partnerUser.lastSeen ?? userInfo.lastSeen,
        };
      }

      this.userCache.set(conversationId, userInfo);
    }

    if (!userInfo) {
      return;
    }

    this.setState(state => {
      const conversations = new Map(state.conversations);
      let conversation = conversations.get(conversationId);

      if (!conversation) {
        conversation = {
          userId: conversationId,
          user: userInfo,
          messages: [],
        };
        this.userCache.set(conversationId, userInfo);
      } else {
        // Update existing conversation with better user info if available
        if (userInfo && userInfo.email) {
          const previousUser = conversation.user;
          conversation.user = {
            ...previousUser,
            ...userInfo,
            id: conversationId,
            email: userInfo.email,
            displayName:
              userInfo.displayName ||
              previousUser?.displayName ||
              userInfo.email,
            avatar: userInfo.avatar ?? previousUser?.avatar,
            isOnline: userInfo.isOnline ?? previousUser?.isOnline,
            lastSeen: userInfo.lastSeen ?? previousUser?.lastSeen,
          };
          this.userCache.set(conversationId, conversation.user);
        }
      }

      const isDuplicate = conversation.messages.some(msg => {
        if (msg.id === actualMessage.id) {
          return true;
        }

        if (msg._isOptimistic && !actualMessage._isOptimistic) {
          const normalizeContent = (content: string) => {
            return HtmlUtils.normalizeContentForComparison(content);
          };

          const normalizedMsgContent = normalizeContent(msg.content);
          const normalizedActualContent = normalizeContent(
            actualMessage.content
          );
          const isSameContent =
            normalizedMsgContent === normalizedActualContent;
          const isSameSender = msg.senderId === actualMessage.senderId;
          const timeDiff = Math.abs(
            new Date(msg.createdAt).getTime() -
              new Date(actualMessage.createdAt).getTime()
          );
          const isRecentDuplicate = timeDiff < 10000; // 10 seconds window for server confirmation

          if (isSameContent && isSameSender && isRecentDuplicate) {
            // Replace optimistic message with server message
            const msgIndex = conversation.messages.indexOf(msg);
            if (msgIndex !== -1) {
              conversation.messages[msgIndex] = {
                ...actualMessage,
                _replacedOptimistic: true,
              };
              console.debug(
                '✅ Replaced optimistic message with server message (normalized content match)'
              );
              return true; // Skip adding as duplicate
            }
          }
        }

        return false;
      });

      if (!isDuplicate) {
        // Add message to conversation
        conversation.messages.push(actualMessage);
        conversation.lastMessage = actualMessage;

        conversations.set(conversationId, conversation);
      } else {
      }

      return {
        ...state,
        conversations,
      };
    });

    // Force UI update for the active conversation
    const currentState = this.getState();
    if (currentState.activeConversationId === conversationId) {
      // Trigger an additional state update to ensure UI refreshes
      setTimeout(() => {
        this.setState(state => ({ ...state }));
      }, 0);
    }
  }

  private handleGameInvite(inviteData: WebSocketMessage['data']): void {
    if (!inviteData?.message) return;

    const message = inviteData.message;
    const currentUserId = this.getCurrentUserId();

    if (message.receiverId === currentUserId) {
      this.addMessageToConversation(message.receiverId, message);
    }

    this.setState(state => ({ ...state }));
  }

  private handleTournamentNotification(notificationData: any): void {}

  private handleFriendRequest(data: any): void {
    // TODO: Show notification to user
  }

  private handleFriendRequestAccepted(data: any): void {
    // TODO: Show notification to user
  }

  private handleFriendRemoved(data: any): void {
    // TODO: Update friends list
  }

  private handleUserBlocked(data: any): void {
    // TODO: Remove conversations with blocked user
    this.blockUserLegacy(data.blockerId);
  }

  private handleUserTyping(data: any): void {
    // TODO: Show typing indicator
  }

  private handleUserStatusChange(data: any): void {
    // TODO: Update user online status in friends list
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = window.setInterval(() => {
      if (
        this.wsConnection &&
        this.wsConnection.readyState === WebSocket.OPEN
      ) {
        this.wsConnection.send(
          JSON.stringify({ type: 'ping', timestamp: Date.now() })
        );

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
      activeConversationId: userId,
    }));

    // Load message history for this conversation
    this.loadMessages(userId);
  }

  public async addMessage(message: Message): Promise<void> {
    const targetUserId =
      message.senderId === this.getCurrentUserId()
        ? message.receiverId
        : message.senderId;

    this.setState(state => {
      const conversations = new Map(state.conversations);
      let conversation = conversations.get(targetUserId);

      if (!conversation) {
        // Skip adding message if conversation doesn't exist
        // Messages should only be added to existing conversations with real user info
        console.warn(
          'DEBUG: Skipping addMessage for non-existent conversation with user:',
          targetUserId
        );
        return state;
      }

      conversation.messages.push(message);
      conversation.lastMessage = message;
      conversations.set(targetUserId, conversation);

      return {
        ...state,
        conversations,
      };
    });
  }

  public addMessageToConversation(userId: number, message: Message): void {
    this.setState(state => {
      const conversations = new Map(state.conversations);
      const conversation = conversations.get(userId);

      if (!conversation) {
        console.warn(
          'DEBUG: Skipping addMessageToConversation for non-existent conversation with user:',
          userId
        );
        return state;
      }

      conversation.messages.push(message);
      conversation.lastMessage = message;
      conversations.set(userId, conversation);

      return {
        ...state,
        conversations,
      };
    });
  }

  public async sendMessage(receiverId: number, content: string): Promise<void> {
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const tempMessage: Message = {
      id: tempId,
      senderId: this.getCurrentUserId(),
      receiverId: receiverId,
      content: content,
      type: 'text',
      createdAt: new Date(),
      updatedAt: new Date(),
      _isOptimistic: true,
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
          messages: [],
        };

        this.setState(state => {
          const conversations = new Map(state.conversations);
          conversations.set(receiverId, conversation!);
          return { ...state, conversations };
        });
      }

      // Send to backend API - no local optimistic update
      const response = await fetch(`/livechat/api/chat/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          receiverId,
          content,
          type: 'text',
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.status}`);
      }

      const result = await response.json();

      if (result.success && result.message) {
      }
    } catch (error) {
      console.error('Error sending message:', error);

      // Remove the optimistic message on error
      this.setState(state => {
        const conversations = new Map(state.conversations);
        const conversation = conversations.get(receiverId);

        if (conversation) {
          // Remove the failed optimistic message
          conversation.messages = conversation.messages.filter(
            msg => msg.id !== tempMessage.id
          );
          conversation.lastMessage =
            conversation.messages.length > 0
              ? conversation.messages[conversation.messages.length - 1]
              : undefined;
          conversations.set(receiverId, conversation);
        }

        return {
          ...state,
          conversations,
          error:
            error instanceof Error ? error.message : 'Failed to send message',
        };
      });
    } finally {
      this.setState(state => ({ ...state, isLoading: false }));
    }
  }

  public async loadMessages(
    userId: number,
    limit = 200,
    offset = 0
  ): Promise<void> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const token = UserStore.getToken();
      if (!token) {
        throw new Error('Authentication required');
      }

      const url = `/livechat/api/chat/messages/${userId}?limit=${limit}&offset=${offset}`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Failed to load messages: ${response.status} - ${errorText}`
        );
      }

      const result = await response.json();

      if (result.success && Array.isArray(result.messages)) {
        this.setState(state => {
          const conversations = new Map(state.conversations);
          let conversation = conversations.get(userId);

          if (!conversation) {
            // Skip creating conversation if we don't have real user info
            // Only load messages for existing conversations
            return state;
          }

          // Use all messages from database - no filtering to ensure complete history

          const allMessages = result.messages;

          // Create a completely new conversation object to prevent reference issues
          const updatedConversation = {
            userId: conversation.userId,
            user: { ...conversation.user }, // Shallow copy user object
            messages: [...allMessages], // Use all messages from database
            lastMessage:
              result.messages.length > 0
                ? JSON.parse(
                    JSON.stringify(result.messages[result.messages.length - 1])
                  )
                : conversation.lastMessage, // Keep existing if no new messages
          };

          conversations.set(userId, updatedConversation);

          return {
            ...state,
            conversations,
          };
        });
      } else {
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      this.setState(state => ({
        ...state,
        error:
          error instanceof Error ? error.message : 'Failed to load messages',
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

      const activeConversationId =
        state.activeConversationId === userId
          ? null
          : state.activeConversationId;

      return {
        ...state,
        conversations,
        activeConversationId,
      };
    });
  }

  // Load existing conversations from backend
  public async loadConversations(): Promise<void> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const token = UserStore.getToken();
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`/livechat/api/chat/conversations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load conversations: ${response.status}`);
      }

      const result = await response.json();

      if (result.success && result.conversations) {
        const currentUserId = this.getCurrentUserId();

        this.setState(state => {
          const conversations = new Map(state.conversations);

          // Add loaded conversations
          result.conversations.forEach((conv: any, index: number) => {
            // Skip conversation with current user (don't show yourself in chat list)
            if (conv.userId === currentUserId) {
              return;
            }

            // Only filter out conversations with obviously fake user data
            // Allow real users through even if we can't fetch their full info
            const user = conv.user;
            if (
              user &&
              user.email &&
              !user.email.startsWith('user') &&
              !user.displayName?.startsWith('user') &&
              typeof user.id === 'number'
            ) {
              const conversationUser: User = {
                id: user.id,
                email: user.email,
                displayName: user.displayName || user.email,
                avatar: user.avatar || undefined,
                isOnline: user.isOnline,
                lastSeen: user.lastSeen,
              };

              const conversation: ChatConversation = {
                userId: conv.userId,
                user: conversationUser,
                messages: conv.lastMessage ? [conv.lastMessage] : [],
                lastMessage: conv.lastMessage,
              };

              conversations.set(conv.userId, conversation);
              this.userCache.set(conv.userId, conversationUser);
            }
          });

          return {
            ...state,
            conversations,
          };
        });
      } else {
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
      this.setState(state => ({
        ...state,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to load conversations',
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
          activeConversationId: user.id,
        };
      }

      // Create new conversation
      const newConversation = {
        userId: user.id,
        user: user,
        messages: [],
      };

      conversations.set(user.id, newConversation);

      return {
        ...state,
        conversations,
        activeConversationId: user.id,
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
    const currentUserId = this.getCurrentUserId();

    return Array.from(state.conversations.values())
      .filter(conversation => conversation.userId !== currentUserId) // Exclude current user
      .sort((a, b) => {
        const aTime = a.lastMessage?.createdAt || new Date(0);
        const bTime = b.lastMessage?.createdAt || new Date(0);
        return new Date(bTime).getTime() - new Date(aTime).getTime();
      });
  }

  // Typing indicator methods
  public startTyping(receiverId: number): void {
    if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
      this.wsConnection.send(
        JSON.stringify({
          type: 'typing_start',
          data: { receiverId },
        })
      );
    }
  }

  public stopTyping(receiverId: number): void {
    if (this.wsConnection && this.wsConnection.readyState === WebSocket.OPEN) {
      this.wsConnection.send(
        JSON.stringify({
          type: 'typing_stop',
          data: { receiverId },
        })
      );
    }
  }

  public async sendGameInvite(inviteeId: number): Promise<boolean> {
    try {
      const response = await fetch(`/livechat/api/chat/game-invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${UserStore.getToken()}`,
        },
        body: JSON.stringify({ inviteeId }),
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
    return isBlocked;
  }

  public async getBlockState(
    userId: number
  ): Promise<{ success: boolean; isBlocked: boolean; error?: string }> {
    const requestId = `getBlockState_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();
    const currentUserId = this.getCurrentUserId();
    const prevBlocked = this.blockedStateMap[userId] || false;

    if (!currentUserId) {
      console.error(
        '[ChatStore] No current user ID available for block state check'
      );
      return { success: false, isBlocked: false, error: 'No current user' };
    }

    try {
      const result = await api.isUserBlocked(currentUserId, userId);
      const durationMs = Date.now() - startTime;

      if (result.success) {
        this.blockedStateMap[userId] = result.isBlocked;
        this.setState(state => ({ ...state }));
      }

      return result;
    } catch (error) {
      const durationMs = Date.now() - startTime;
      return { success: false, isBlocked: false, error: 'Network error' };
    }
  }

  public async blockUser(
    userId: number
  ): Promise<{ success: boolean; error?: string }> {
    const requestId = `blockUser_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();
    const prevBlocked = this.blockedStateMap[userId] || false;

    try {
      const result = await api.blockUser(userId);
      const durationMs = Date.now() - startTime;

      if (result.success) {
        // After successful block, refresh block state
        await this.getBlockState(userId);
      }

      return result;
    } catch (error) {
      const durationMs = Date.now() - startTime;
      return { success: false, error: 'Network error' };
    }
  }

  public async unblockUser(
    userId: number
  ): Promise<{ success: boolean; error?: string }> {
    const requestId = `unblockUser_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();
    const prevBlocked = this.blockedStateMap[userId] || false;

    try {
      const result = await api.unblockUser(userId);
      const durationMs = Date.now() - startTime;

      if (result.success) {
        // After successful unblock, refresh block state
        await this.getBlockState(userId);
      }

      return result;
    } catch (error) {
      const durationMs = Date.now() - startTime;
      return { success: false, error: 'Network error' };
    }
  }

  public async refreshBlockStates(
    optionalUserIds?: number[]
  ): Promise<{ success: boolean; error?: string }> {
    const requestId = `refreshBlockStates_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    try {
      let userIds = optionalUserIds;
      if (!userIds) {
        // Get all conversation user IDs from raw conversations (before filtering current user)
        const state = this.getState();
        userIds = Array.from(state.conversations.values()).map(
          conv => conv.userId
        );
      }

      if (userIds.length === 0) {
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
      }

      return { success: result.success, error: result.error };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      return { success: false, error: 'Network error' };
    }
  }

  // Legacy mock methods for backward compatibility (will be removed)
  public blockUserMock(userId: number): void {
    console.warn(
      '[ChatStore] blockUserMock is deprecated, use blockUser() instead'
    );
    this.blockUser(userId);
  }

  public unblockUserMock(userId: number): void {
    console.warn(
      '[ChatStore] unblockUserMock is deprecated, use unblockUser() instead'
    );
    this.unblockUser(userId);
  }

  public getAllBlockedUsersMock(): number[] {
    return Object.keys(this.blockedStateMap)
      .map(Number)
      .filter(userId => this.blockedStateMap[userId]);
  }

  // Connection management methods for ChatPage compatibility
  public async connect(): Promise<void> {
    const currentUser = UserStore.getCurrentUser();
    if (currentUser && currentUser.id) {
      this.connectWebSocket(Number(currentUser.id));
    }
  }

  public disconnect(): void {
    this.disconnectWebSocket();
  }

  // Initialize all block states
  public async initializeAllBlockStates(): Promise<void> {
    try {
      await this.refreshBlockStates();
    } catch (error) {
      console.error('[ChatStore] Failed to initialize block states:', error);
    }
  }

  // Create conversation with user info for NewChatDialog compatibility
  public async createConversationWithUser(
    userId: number,
    userInfo: { email: string; displayName?: string }
  ): Promise<void> {
    this.setState(state => {
      const conversations = new Map(state.conversations);

      // Check if conversation already exists
      if (conversations.has(userId)) {
        return {
          ...state,
          activeConversationId: userId,
        };
      }

      // Create new conversation
      const newConversation: ChatConversation = {
        userId: userId,
        user: {
          id: userId,
          email: userInfo.email,
          displayName: userInfo.displayName,
        },
        messages: [],
        lastMessage: undefined,
      };

      conversations.set(userId, newConversation);

      return {
        ...state,
        conversations,
        activeConversationId: userId,
      };
    });
  }
}
