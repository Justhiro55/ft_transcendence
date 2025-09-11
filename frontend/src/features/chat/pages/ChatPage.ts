import { BasePage } from '../../../app/pages/BasePage.js';
import { Page } from '../../../shared/components/layout/Page.js';
import { ChatStore } from '../store/ChatStore.js';
import { Friend, FriendStore } from '../store/FriendStore.js';
import { ConversationList } from '../components/ConversationList.js';
import { ChatWindow } from '../components/ChatWindow.js';
import { BlockUserDialog } from '../components/BlockUserDialog.js';
import { UnblockUserDialog } from '../components/UnblockUserDialog.js';
import { SuccessToast } from '../components/SuccessToast.js';
import { NewChatDialog } from '../components/NewChatDialog.js';
import { TabNavigation, TabType } from '../components/TabNavigation.js';
import { FriendsList } from '../components/FriendsList.js';
import { Router } from '../../../app/router.js';

export class ChatPage extends BasePage {
	private chatStore: ChatStore;
	private friendStore: FriendStore;
	private conversationList: ConversationList;
	private friendsList: FriendsList;
	private chatWindow: ChatWindow;
	private tabNavigation: TabNavigation;
	private blockStatesInitialized = false;
	private currentTab: TabType = 'messages';
	protected element: HTMLElement | null = null;

	constructor(chatStore?: ChatStore) {
		super();
		// Use provided global ChatStore or create new one as fallback
		this.chatStore = chatStore || new ChatStore();
		this.friendStore = new FriendStore();
		this.conversationList = new ConversationList();
		this.friendsList = new FriendsList();
		this.tabNavigation = new TabNavigation({
			onTabChange: (tab) => this.handleTabChange(tab)
		});
		this.chatWindow = new ChatWindow();
		
		this.setupEventListeners();
		this.setupStoreSubscription();
		this.setupFriendStoreSubscription();
		this.setupBlockStateCallbacks();
		this.setupFriendsListCallbacks();
	}

	protected createContent(): HTMLElement {
		// Create main chat section
		const chatSection = this.createChatSection();

		return Page({
			className: 'bg-secondary-50',
			children: [chatSection],
			includeFooter: false,
			onDestroy: () => this.unmount(),
		});
	}

	private createChatSection(): HTMLElement {
		const chatSection = document.createElement('div');
		chatSection.className = 'flex h-full';
		chatSection.style.height = 'calc(100vh - 80px)'; // Adjust for header height

		// Sidebar
		const sidebar = this.createSidebar();
		chatSection.appendChild(sidebar);

		// Main chat
		const mainArea = this.createMainChatArea();
		chatSection.appendChild(mainArea);

		return chatSection;
	}

	private createSidebar(): HTMLElement {
		const sidebar = document.createElement('div');
		sidebar.className = 'w-80 bg-white border-r border-secondary-200 shadow-sm';

		// Tab Navigation
		sidebar.appendChild(this.tabNavigation.getElement());

		// Tab Content Container
		const contentContainer = document.createElement('div');
		contentContainer.className = 'flex-1 overflow-hidden';
		contentContainer.id = 'tab-content';

		// Messages Content (default)
		const messagesContent = this.createMessagesContent();
		messagesContent.id = 'messages-content';
		messagesContent.style.display = 'block';
		contentContainer.appendChild(messagesContent);

		// Friends Content
		const friendsContent = this.createFriendsContent();
		friendsContent.id = 'friends-content';
		friendsContent.style.display = 'none';
		contentContainer.appendChild(friendsContent);

		sidebar.appendChild(contentContainer);

		return sidebar;
	}

	private createMessagesContent(): HTMLElement {
		const container = document.createElement('div');
		container.className = 'h-full flex flex-col';

		// Header with New Chat button
		const header = document.createElement('div');
		header.className = 'p-4 border-b border-secondary-200 bg-secondary-50';

		const headerContent = document.createElement('div');
		headerContent.className = 'flex items-center justify-between';

		const title = document.createElement('h3');
		title.className = 'text-sm font-medium text-secondary-900';
		title.textContent = 'Recent Conversations';

		// New chat button
		const newChatButton = document.createElement('button');
		newChatButton.className = 'p-2 text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition-colors';
		newChatButton.title = 'Start new chat';
		newChatButton.innerHTML = `
			<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
			</svg>
		`;
		newChatButton.onclick = () => this.handleNewChat();

		headerContent.appendChild(title);
		headerContent.appendChild(newChatButton);
		header.appendChild(headerContent);
		container.appendChild(header);

		// Conversations list
		const conversationsContainer = document.createElement('div');
		conversationsContainer.className = 'flex-1 overflow-hidden';
		conversationsContainer.appendChild(this.conversationList.getElement());
		container.appendChild(conversationsContainer);

		return container;
	}

	private createFriendsContent(): HTMLElement {
		const container = document.createElement('div');
		container.className = 'h-full';
		container.appendChild(this.friendsList.getElement());
		return container;
	}

	private createMainChatArea(): HTMLElement {
		const mainArea = document.createElement('div');
		mainArea.className = 'flex-1 bg-white';
		mainArea.appendChild(this.chatWindow.getElement());

		return mainArea;
	}

	private handleTabChange(tab: TabType): void {
		this.currentTab = tab;

		// Hide all content
		const messagesContent = document.getElementById('messages-content');
		const friendsContent = document.getElementById('friends-content');

		if (messagesContent) messagesContent.style.display = 'none';
		if (friendsContent) friendsContent.style.display = 'none';

		// Show selected content
		if (tab === 'messages' && messagesContent) {
			messagesContent.style.display = 'block';
		} else if (tab === 'friends' && friendsContent) {
			friendsContent.style.display = 'block';
		}
	}

	private setupFriendStoreSubscription(): void {
		// Set up friend store for components
		this.friendsList.setFriendStore(this.friendStore);
		
		// Subscribe to friend store changes
		this.friendStore.subscribe((state) => {
			this.friendsList.updateFriends(state.friends);
		});
	}

	private setupFriendsListCallbacks(): void {
		this.friendsList.setOnStartChat(async (userId: number) => {
			// Find friend info from friends list
			const friendState = this.friendStore.getState();
			const friend = friendState.friends.find(f => f.id === userId);
			if (friend) {
				// Create conversation with friend info
				await this.chatStore.createConversationWithUser(userId, {
					email: friend.email,
					displayName: friend.displayName
				});
			} else {
				// Fallback - just set active conversation
				this.chatStore.setActiveConversation(userId);
			}
			
			// Switch to messages tab and load messages
			this.tabNavigation.setActiveTab('messages');
			this.chatStore.loadMessages(userId);
			this.chatWindow.focus();
		});
	}

	private setupEventListeners(): void {
		// Handle conversation selection
		this.conversationList.onConversationSelected(async (userId: number) => {
			this.chatStore.setActiveConversation(userId);
			
			// Load block state for selected user
			await this.chatStore.getBlockState(userId);
			
			this.chatStore.loadMessages(userId);
			this.chatWindow.focus();
		});

		// Handle sending messages
		this.chatWindow.onSendMessage((content: string) => {
			const activeConversation = this.chatStore.getActiveConversation();
			if (activeConversation) {
				this.chatStore.sendMessage(activeConversation.userId, content);
			}
		});

		// Handle game invites
		document.addEventListener('sendGameInvite', (event: Event) => {
			const customEvent = event as CustomEvent;
			this.handleGameInvite(customEvent.detail.receiverId);
		});

		document.addEventListener('gameInviteResponse', (event: Event) => {
			const customEvent = event as CustomEvent;
			this.handleGameInviteResponse(customEvent.detail);
		});

		// Handle block user
		document.addEventListener('blockUser', (event: Event) => {
			const customEvent = event as CustomEvent;
			this.handleBlockUser(customEvent.detail.userId);
		});

		// Handle unblock user
		document.addEventListener('unblockUser', (event: Event) => {
			const customEvent = event as CustomEvent;
			this.handleUnblockUser(customEvent.detail.userId);
		});

		// Handle view profile
		document.addEventListener('viewProfile', (event: Event) => {
			const customEvent = event as CustomEvent;
			this.handleViewProfile(customEvent.detail.userId);
		});

		// Handle friend added
		document.addEventListener('friendAdded', (event: Event) => {
			const customEvent = event as CustomEvent;
			this.handleFriendAdded(customEvent.detail);
		});
	}

	private setupStoreSubscription(): void {
		this.chatStore.subscribe((state) => {
			// Update conversations list only after block states are initialized
			if (this.blockStatesInitialized) {
				console.log('[ChatPage] Updating ConversationList with block states initialized');
				const conversations = this.chatStore.getAllConversations();
				this.conversationList.updateConversations(conversations);
			} else {
				console.log('[ChatPage] Skipping ConversationList update - block states not yet initialized');
			}

			// Update active conversation in chat window
			const activeConversation = this.chatStore.getActiveConversation();
			this.chatWindow.setConversation(activeConversation);

			// Handle connection status
			this.updateConnectionStatus(state.isConnected);

			// Show errors if any
			if (state.error) {
				this.showError(state.error);
			}
		});
	}

	private setupBlockStateCallbacks(): void {
		// Set up block state callback for both components
		const blockStateCallback = (userId: number) => this.chatStore.isUserBlockedMock(userId);
		
		this.conversationList.setBlockStateCallback(blockStateCallback);
		this.chatWindow.setBlockStateCallback(blockStateCallback);
	}

	private handleGameInvite(receiverId: number): void {
		console.log('Sending game invite to user:', receiverId);

		fetch('/api/chat/users/' + receiverId + '/game-invite', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				expiresInMinutes: 5
			})
		})
		.then(response => response.json())
		.then(result => {
			if (result.success) {
				SuccessToast.show('Game invite sent successfully!');
			} else {
				this.showError(result.error || 'Failed to send game invite');
			}
		})
		.catch(error => {
			console.error('Error sending game invite:', error);
			this.showError('Failed to send game invite');
		});
	}

	private handleGameInviteResponse(data: { token: string; accept: boolean }): void {
		console.log('Responding to game invite:', data);

		fetch('/api/chat/game-invites/respond', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(data)
		})
		.then(response => response.json())
		.then(result => {
			if (result.success) {
				if (data.accept) {
					SuccessToast.show('Game invite accepted!');
					// Redirect to game
					Router.getInstance().navigate('/game');
				} else {
					SuccessToast.show('Game invite declined.');
				}
			} else {
				this.showError(result.error || 'Failed to respond to game invite');
			}
		})
		.catch(error => {
			console.error('Error responding to game invite:', error);
			this.showError('Failed to respond to game invite');
		});
	}

	private async handleNewChat(): Promise<void> {
		try {
			const dialog = new NewChatDialog();
			dialog.setFriendStore(this.friendStore); // Set FriendStore for friend add functionality
			const result = await dialog.show();
			
			if (result.confirmed && result.selectedUser) {
				console.log('Starting chat with user:', result.selectedUser);
				
				// Create conversation with user info
				await this.chatStore.createConversationWithUser(result.selectedUser.id, {
					email: result.selectedUser.email,
					displayName: result.selectedUser.displayName
				});
				
				// Switch to messages tab and load messages
				this.tabNavigation.setActiveTab('messages');
				this.chatStore.loadMessages(result.selectedUser.id);
				this.chatWindow.focus();
			}
		} catch (error) {
			console.error('Error handling new chat:', error);
			this.showError('Failed to start new chat');
		}
	}

	private async handleBlockUser(userId: number): Promise<void> {
		try {
			// Get user info from active conversation
			const activeConversation = this.chatStore.getActiveConversation();
			if (!activeConversation || activeConversation.userId !== userId) {
				throw new Error('User information not found');
			}
			
			const dialog = new BlockUserDialog();
			const confirmed = await dialog.show(activeConversation.user);
			
			if (confirmed) {
				console.log('Blocking user:', userId);
				const result = await this.chatStore.blockUser(userId);
				
				if (result.success) {
					SuccessToast.show('User blocked successfully');
					// Refresh conversation list to show block status
					const conversations = this.chatStore.getAllConversations();
					this.conversationList.updateConversations(conversations);
					// Update chat window if this user is currently active
					const activeConversation = this.chatStore.getActiveConversation();
					this.chatWindow.setConversation(activeConversation);
				} else {
					this.showError(result.error || 'Failed to block user');
				}
			}
		} catch (error) {
			console.error('Error blocking user:', error);
			this.showError('Failed to block user');
		}
	}

	private async handleUnblockUser(userId: number): Promise<void> {
		try {
			// Get user info from active conversation
			const activeConversation = this.chatStore.getActiveConversation();
			if (!activeConversation || activeConversation.userId !== userId) {
				throw new Error('User information not found');
			}
			
			const dialog = new UnblockUserDialog();
			const confirmed = await dialog.show(activeConversation.user);
			
			if (confirmed) {
				console.log('Unblocking user:', userId);
				const result = await this.chatStore.unblockUser(userId);
				
				if (result.success) {
					SuccessToast.show('User unblocked successfully');
					// Refresh conversation list to show updated block status
					const conversations = this.chatStore.getAllConversations();
					this.conversationList.updateConversations(conversations);
					// Update chat window if this user is currently active
					const activeConversation = this.chatStore.getActiveConversation();
					this.chatWindow.setConversation(activeConversation);
				} else {
					this.showError(result.error || 'Failed to unblock user');
				}
			}
		} catch (error) {
			console.error('Error unblocking user:', error);
			this.showError('Failed to unblock user');
		}
	}

	private handleViewProfile(userId: number): void {
		console.log('Viewing profile for user:', userId);
		Router.getInstance().navigate('/profile/' + userId);
	}

	private handleFriendAdded(detail: { friend: Friend }): void {
		console.log('Friend added:', detail);
		// Add the friend directly to the friends list
		this.friendsList.addFriend(detail.friend);
		
		// Switch to friends tab to show the new friend
		this.tabNavigation.setActiveTab('friends');
	}

	private updateConnectionStatus(isConnected: boolean): void {
		// Could add connection status indicator to UI
		console.log('Connection status:', isConnected ? 'connected' : 'disconnected');
	}

	private showError(message: string): void {
		console.error('Chat error:', message);
		// Could show toast notification for errors
	}

	async mount(target: HTMLElement): Promise<void> {
		console.log('[ChatPage] Mounting...');
		
		// Create and mount content
		const content = this.createContent();
		this.element = content;
		target.appendChild(content);
		
		// Initialize chat store
		await this.initializeChatStore();
	}

	private async initializeChatStore(): Promise<void> {
		try {
			console.log('[ChatPage] Initializing chat store...');
			
			// Load conversations first
			console.log('[ChatPage] Loading conversations...');
			await this.chatStore.loadConversations();
			console.log('[ChatPage] Conversations loaded');
			
			// Load friends list
			console.log('[ChatPage] Loading friends...');
			await this.friendStore.loadFriends();
			console.log('[ChatPage] Friends loaded');
			
			// Initialize block states after conversations are loaded
			console.log('[ChatPage] Initializing block states...');
			await this.chatStore.initializeAllBlockStates();
			this.blockStatesInitialized = true;
			console.log('[ChatPage] Block states initialized');
			
			// Update conversation list with block states applied
			console.log('[ChatPage] Updating conversation list with initialized block states');
			const conversations = this.chatStore.getAllConversations();
			this.conversationList.updateConversations(conversations);
			
			// Only connect if not already connected (for global instance)
			const state = this.chatStore.getState();
			if (!state.isConnected) {
				console.log('[ChatPage] Connecting WebSocket...');
				await this.chatStore.connect();
				console.log('[ChatPage] WebSocket connected');
			} else {
				console.log('[ChatPage] WebSocket already connected globally');
			}
			
		} catch (error) {
			console.error('[ChatPage] Error initializing chat store:', error);
			this.showError('Failed to load chat data');
		}
	}

	update(data?: unknown): void {
		console.log('[ChatPage] Updating...', data);
		// Implementation can be added if needed
	}

	unmount(): void {
		console.log('[ChatPage] Unmounting...');
		this.chatStore.disconnect();
		if (this.element && this.element.parentNode) {
			this.element.parentNode.removeChild(this.element);
		}
		this.element = null;
	}
}
