import { BasePage } from '../../../app/pages/BasePage.js';
import { Page } from '../../../shared/components/layout/Page.js';
import { ChatStore } from '../store/ChatStore.js';
// import { FriendStore } from '../store/FriendStore.js';
import { ConversationList } from '../components/ConversationList.js';
import { ChatWindow } from '../components/ChatWindow.js';
import { BlockUserDialog } from '../components/BlockUserDialog.js';
import { UnblockUserDialog } from '../components/UnblockUserDialog.js';
import { SuccessToast } from '../components/SuccessToast.js';
import { NewChatDialog } from '../components/NewChatDialog.js';
import { Router } from '../../../app/router.js';

export class ChatPage extends BasePage {
	private chatStore: ChatStore;
	// private friendStore: FriendStore;
	private conversationList: ConversationList;
	private chatWindow: ChatWindow;
	private blockStatesInitialized = false;
	protected element: HTMLElement | null = null;

	constructor() {
		super();
		this.chatStore = new ChatStore();
		// this.friendStore = new FriendStore();
		this.conversationList = new ConversationList();
		this.chatWindow = new ChatWindow();
		
		this.setupEventListeners();
		this.setupStoreSubscription();
		this.setupBlockStateCallbacks();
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

		// Sidebar header
		const sidebarHeader = document.createElement('div');
		sidebarHeader.className = 'p-6 border-b border-secondary-200 bg-secondary-50';

		const headerContent = document.createElement('div');
		headerContent.className = 'flex items-center justify-between';

		const title = document.createElement('h2');
		title.className = 'text-lg font-semibold text-secondary-900';
		title.textContent = 'Messages';

		// New chat button
		const newChatButton = document.createElement('button');
		newChatButton.className = 'p-2 text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition-colors';
		newChatButton.title = 'Start new chat';
		newChatButton.innerHTML = `
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
			</svg>
		`;
		newChatButton.onclick = () => this.handleNewChat();

		headerContent.appendChild(title);
		headerContent.appendChild(newChatButton);
		sidebarHeader.appendChild(headerContent);
		sidebar.appendChild(sidebarHeader);

		// Conversations list
		const conversationsContainer = document.createElement('div');
		conversationsContainer.className = 'flex-1 overflow-hidden';
		conversationsContainer.appendChild(this.conversationList.getElement());
		sidebar.appendChild(conversationsContainer);

		return sidebar;
	}

	private createMainChatArea(): HTMLElement {
		const mainArea = document.createElement('div');
		mainArea.className = 'flex-1 bg-white';
		mainArea.appendChild(this.chatWindow.getElement());

		return mainArea;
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

		// Handle view profile
		document.addEventListener('viewProfile', (event: Event) => {
			const customEvent = event as CustomEvent;
			this.handleViewProfile(customEvent.detail.userId);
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
				console.log('Game invite sent successfully');
			} else {
				this.showError(result.error || 'Failed to send game invite');
			}
		})
		.catch(error => {
			console.error('Error sending game invite:', error);
			this.showError('Failed to send game invite');
		});
	}

	private handleGameInviteResponse(detail: any): void {
		console.log('Game invite response:', detail);
	}

	private async handleBlockUser(userId: number): Promise<void> {
		const activeConversation = this.chatStore.getActiveConversation();
		if (!activeConversation) return;

		const userName = activeConversation.user.displayName || activeConversation.user.email;
		const isCurrentlyBlocked = this.chatStore.isUserBlockedMock(userId);
		
		// Disable block button during operation
		const blockButton = document.querySelector(`button[onclick*="blockUser"]`) as HTMLButtonElement;
		if (blockButton) {
			blockButton.disabled = true;
			blockButton.innerHTML = `
				<svg class="w-4 h-4 animate-spin mr-1" fill="none" viewBox="0 0 24 24">
					<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
					<path class="opacity-75" fill="currentColor" d="m100 50l50 0a50 50 0 0 1 0 100l-50 0a50 50 0 0 1 0-100"></path>
				</svg>
				処理中...
			`;
		}

		try {
			if (isCurrentlyBlocked) {
				// Show unblock dialog
				const dialog = new UnblockUserDialog();
				const result = await dialog.show(activeConversation.user);
				
				if (result.confirmed) {
					const apiResult = await this.chatStore.unblockUser(userId);
					if (apiResult.success) {
						SuccessToast.show(`${userName}のブロックを解除しました`);
						// Force update conversation list to reflect block state change
						const conversations = this.chatStore.getAllConversations();
						this.conversationList.updateConversations(conversations);
					} else {
						this.showError(`ブロック解除に失敗しました: ${apiResult.error || 'Unknown error'}`);
						console.error('Unblock API error:', apiResult.error);
					}
				}
			} else {
				// Show block dialog
				const dialog = new BlockUserDialog();
				const result = await dialog.show(activeConversation.user);
				
				if (result.confirmed) {
					const apiResult = await this.chatStore.blockUser(userId);
					if (apiResult.success) {
						SuccessToast.show(`${userName}をブロックしました`);
						// Force update conversation list to reflect block state change
						const conversations = this.chatStore.getAllConversations();
						this.conversationList.updateConversations(conversations);
					} else {
						this.showError(`ブロックに失敗しました: ${apiResult.error || 'Unknown error'}`);
						console.error('Block API error:', apiResult.error);
					}
				}
			}
		} catch (error) {
			this.showError('ネットワークエラーが発生しました');
			console.error('Block operation exception:', error);
		} finally {
			// Re-enable block button
			if (blockButton) {
				blockButton.disabled = false;
				blockButton.innerHTML = isCurrentlyBlocked ? 
					`<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
					</svg>` :
					`<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636" />
					</svg>`;
			}
		}
	}

	private handleViewProfile(userId: number): void {
		console.log('Navigating to profile:', userId);
		
		const activeConversation = this.chatStore.getActiveConversation();
		if (activeConversation) {
			const userName = activeConversation.user.displayName || activeConversation.user.email;
			
			// 相手のプロフィールページに遷移
			try {
				Router.getInstance().navigate(`/profile/view/${userId}`);
				SuccessToast.show(`${userName}のプロフィールに移動中...`);
			} catch (error) {
				console.error('Navigation error:', error);
				SuccessToast.show(`${userName}のプロフィール機能は準備中です`);
			}
		}
	}

	private async handleNewChat(): Promise<void> {
		console.log('Opening new chat dialog');
		
		const dialog = new NewChatDialog();
		const result = await dialog.show();
		
		if (result.confirmed && result.selectedUser) {
			// Start new conversation with selected user
			this.chatStore.startNewConversation(result.selectedUser);
			SuccessToast.show(`${result.selectedUser.displayName || result.selectedUser.email}とのチャットを開始しました`);
		}
	}


	private updateConnectionStatus(isConnected: boolean): void {
		if (!isConnected) {
			console.warn('WebSocket disconnected. Attempting to reconnect...');
		}
	}

	private showError(error: string): void {
		console.error('Chat error:', error);
		
		// Create error toast
		const errorToast = document.createElement('div');
		errorToast.className = 'fixed top-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 transition-all duration-300';
		errorToast.innerHTML = `
			<div class="flex items-center gap-2">
				<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
				</svg>
				<span>${error}</span>
			</div>
		`;
		
		document.body.appendChild(errorToast);
		
		// Auto remove after 5 seconds
		setTimeout(() => {
			if (errorToast.parentNode) {
				errorToast.classList.add('opacity-0', 'translate-x-full');
				setTimeout(() => {
					document.body.removeChild(errorToast);
				}, 300);
			}
		}, 5000);
	}

	public mount(target: HTMLElement): void {
	target.innerHTML = '';
	const content = this.createContent();
	target.appendChild(content);
	this.element = content;

	// Get current user ID from JWT token
	const userId = this.chatStore.getCurrentUserId();
	if (userId) {
		// Load existing conversations first (async)
		this.chatStore.loadConversations().then(async () => {
			console.log('[ChatPage] Conversations loaded, now loading block states...');
			
			// Load block states for all conversation users
			const blockResult = await this.chatStore.refreshBlockStates();
			console.log('[ChatPage] Block states loaded:', blockResult);
			
			// Mark block states as initialized
			this.blockStatesInitialized = true;
			console.log('[ChatPage] Block states initialized flag set to true');
			
			// Force update conversations list with block states
			const conversations = this.chatStore.getAllConversations();
			this.conversationList.updateConversations(conversations);
			console.log('[ChatPage] ConversationList updated with block states');
			
			// Then connect WebSocket
			this.chatStore.connectWebSocket(userId);
		});
	} else {
		console.error('No authenticated user found for WebSocket connection');
	}
}

	public update(data?: unknown): void {
		console.log('ChatPage update called with:', data);
	}

	public unmount(): void {
		// Clean up WebSocket connection
		this.chatStore.disconnectWebSocket();

		if (this.element && this.element.parentNode) {
			this.element.parentNode.removeChild(this.element);
		}
		this.element = null;
	}
}