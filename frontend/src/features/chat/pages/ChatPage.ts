import { BasePage } from '../../../app/pages/BasePage.js';
import { Page } from '../../../shared/components/layout/Page.js';
import { Container } from '../../../shared/components/layout/Container.js';
import { ChatStore } from '../store/ChatStore.js';
import { ConversationList } from '../components/ConversationList.js';
import { ChatWindow } from '../components/ChatWindow.js';

export class ChatPage extends BasePage {
	private chatStore: ChatStore;
	private conversationList: ConversationList;
	private chatWindow: ChatWindow;
	protected element: HTMLElement | null = null;

	constructor() {
		super();
		this.chatStore = new ChatStore();
		this.conversationList = new ConversationList();
		this.chatWindow = new ChatWindow();
		
		this.setupEventListeners();
		this.setupStoreSubscription();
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

		const title = document.createElement('h2');
		title.className = 'text-lg font-semibold text-secondary-900 mb-2';
		title.textContent = 'Messages';

		const onlineCount = document.createElement('div');
		onlineCount.className = 'text-sm text-secondary-500';
		onlineCount.id = 'online-count';
		onlineCount.textContent = 'Loading...';

		sidebarHeader.appendChild(title);
		sidebarHeader.appendChild(onlineCount);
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
		document.addEventListener('sendGameInvite', (event: CustomEvent) => {
			this.handleGameInvite(event.detail.receiverId);
		});

		document.addEventListener('gameInviteResponse', (event: CustomEvent) => {
			this.handleGameInviteResponse(event.detail);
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

			// Update online count
			this.updateOnlineCount(state.onlineUsers.size);

			// Handle connection status
			this.updateConnectionStatus(state.isConnected);

			// Show errors if any
			if (state.error) {
				this.showError(state.error);
			}
		});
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

	private updateOnlineCount(count: number): void {
		const onlineCountElement = document.getElementById('online-count');
		if (onlineCountElement) {
			onlineCountElement.textContent = `${count} online`;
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

		const userId = 1;
		this.chatStore.connectWebSocket(userId);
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