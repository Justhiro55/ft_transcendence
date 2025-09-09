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
		this.conversationList.onConversationSelected((userId: number) => {
			this.chatStore.setActiveConversation(userId);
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
			// Update conversations list
			const conversations = this.chatStore.getAllConversations();
			this.conversationList.updateConversations(conversations);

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
		
		if (isCurrentlyBlocked) {
			// Show unblock dialog
			const dialog = new UnblockUserDialog();
			const result = await dialog.show(activeConversation.user);
			
			if (result.confirmed) {
				this.chatStore.unblockUserMock(userId);
				SuccessToast.show(`${userName}のブロックを解除しました`);
			}
		} else {
			// Show block dialog
			const dialog = new BlockUserDialog();
			const result = await dialog.show(activeConversation.user);
			
			if (result.confirmed) {
				this.chatStore.blockUserMock(userId);
				SuccessToast.show(`${userName}をブロックしました`);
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
		this.chatStore.loadConversations().then(() => {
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