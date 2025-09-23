import { ChatConversation, Message } from '../types/index.js';
import { ChatMessage } from './ChatMessage.js';
import { HtmlUtils } from '../../../shared/utils/htmlUtils.js';

export class ChatWindow {
	private element: HTMLElement;
	private messagesContainer!: HTMLElement;
	private messageInput!: HTMLInputElement;
	private conversation: ChatConversation | null = null;
	private messageComponents: Map<string, ChatMessage> = new Map();
	private sendMessageCallback?: (content: string) => void;
	private currentUserId: number = 1; // This should come from auth store
	private isUserBlockedCallback?: (userId: number) => boolean;
	private onlineUsers: any[] = [];

	constructor() {
		this.element = this.createElement();
		this.getCurrentUserId();

		// Load online users immediately and set up refresh interval
		this.loadOnlineUsers();
		setInterval(() => this.loadOnlineUsers(), 60000); // 60 seconds to match heartbeat interval

		console.log('[ChatWindow] Constructor completed, online users will be loaded');
	}
	private getCurrentUserId(): void {
		try {
			// Import UserStore dynamically to avoid circular dependencies
			import('../../user/store/UserStore.js').then(({ UserStore }) => {
				const token = UserStore.getToken();
				if (token) {
					// Decode JWT to get user ID
					const payload = JSON.parse(atob(token.split('.')[1]));
					this.currentUserId = payload.id || 1;
					console.log('ChatWindow: Current user ID set to:', this.currentUserId);

					// Re-render messages if we have a conversation to apply correct alignment
					if (this.conversation) {
						this.renderMessages();
					}
				}
			}).catch(error => {
				console.error('Error getting current user ID:', error);
				this.currentUserId = 1; // fallback
			});
		} catch (error) {
			console.error('Error getting current user ID:', error);
			this.currentUserId = 1; // fallback
		}
	}

	private async loadOnlineUsers(): Promise<void> {
		console.log('[ChatWindow] loadOnlineUsers() called');
		try {
			console.log('[ChatWindow] Importing UserStore...');
			// Import UserStore dynamically to avoid circular dependencies
			const { UserStore } = await import('../../user/store/UserStore.js');
			console.log('[ChatWindow] UserStore imported successfully');

			console.log('[ChatWindow] Calling UserStore.getOnlineUsers()...');
			this.onlineUsers = await UserStore.getOnlineUsers();
			console.log('[ChatWindow] Loaded online users:', this.onlineUsers.length, 'users');
			console.log('[ChatWindow] Online users data:', this.onlineUsers);

			// Re-render header if we have a conversation to update online status
			if (this.conversation) {
				console.log('[ChatWindow] Updating header with conversation:', this.conversation.user.id);
				this.updateHeader();
			} else {
				console.log('[ChatWindow] No conversation set, skipping header update');
			}
		} catch (error) {
			console.error('[ChatWindow] Failed to load online users:', error);
			console.error('[ChatWindow] Error details:', error);
		}
	}

	private isUserOnline(userId: number): boolean {
		console.log(`[ChatWindow] Checking online status for user ${userId}`);
		console.log(`[ChatWindow] Current onlineUsers array:`, this.onlineUsers);
		console.log(`[ChatWindow] onlineUsers length:`, this.onlineUsers.length);

		if (this.onlineUsers.length > 0) {
			console.log(`[ChatWindow] First online user:`, this.onlineUsers[0]);
			console.log(`[ChatWindow] Online user IDs:`, this.onlineUsers.map(u => u.id));
		}

		const isOnline = this.onlineUsers.some(user => user.id === userId);
		console.log(`[ChatWindow] User ${userId} online status:`, isOnline);
		return isOnline;
	}

	private createOnlineIndicator(isOnline: boolean): string {
		return isOnline
			? '<span class="w-3 h-3 bg-green-500 rounded-full border-2 border-white absolute -bottom-1 -right-1 animate-pulse"></span>'
			: '<span class="w-3 h-3 bg-gray-400 rounded-full border-2 border-white absolute -bottom-1 -right-1"></span>';
	}

	private createElement(): HTMLElement {
		const container = document.createElement('div');
		container.className = 'h-full bg-white flex flex-col';

		// Chat header
		const header = this.createHeader();
		container.appendChild(header);

		// Messages area
		const messagesArea = document.createElement('div');
		messagesArea.className = 'flex-1 overflow-y-auto p-4';
		messagesArea.id = 'messages-container';
		this.messagesContainer = messagesArea;
		container.appendChild(messagesArea);

		// Message input area
		const inputArea = this.createInputArea();
		container.appendChild(inputArea);

		return container;
	}

	private createHeader(): HTMLElement {
		const header = document.createElement('div');
		header.className = 'p-6 border-b border-secondary-200 bg-secondary-50';
		header.id = 'chat-header';

		// Default empty state
		header.innerHTML = `
			<div class="text-center text-secondary-500">
				<svg class="mx-auto h-12 w-12 text-secondary-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
				</svg>
				<p class="text-lg font-medium text-secondary-900">Select a conversation</p>
				<p class="text-sm text-secondary-500 mt-1">Choose a conversation from the sidebar to start chatting</p>
			</div>
		`;

		return header;
	}

	private createInputArea(): HTMLElement {
		const inputArea = document.createElement('div');
		inputArea.className = 'p-6 border-t border-secondary-200 bg-white';
		inputArea.id = 'input-area';

		// Message form
		const form = document.createElement('form');
		form.className = 'flex items-center gap-3';
		form.onsubmit = (e) => this.handleSendMessage(e);

		// Message input
		const input = document.createElement('input');
		input.type = 'text';
		input.placeholder = 'Type a message...';
		input.className = 'form-input flex-1';
		input.disabled = true;
		this.messageInput = input;

		// Send button
		const sendButton = document.createElement('button');
		sendButton.type = 'submit';
		sendButton.className = 'btn btn-primary px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed';
		sendButton.textContent = 'Send';
		sendButton.disabled = true;

		form.appendChild(input);
		form.appendChild(sendButton);
		inputArea.appendChild(form);

		return inputArea;
	}

	private handleSendMessage(event: Event): void {
		event.preventDefault();

		const content = this.messageInput.value.trim();
		if (!content || !this.conversation) return;

		this.sendMessageCallback?.(content);
		this.messageInput.value = '';
	}


	public setConversation(conversation: ChatConversation | null): void {
		console.log('[ChatWindow] Setting conversation:', conversation?.user?.id);
		this.conversation = conversation;

		// Load online users when conversation is set to ensure fresh data
		this.loadOnlineUsers().then(() => {
			this.updateHeader();
		});

		this.updateInputState();
		this.renderMessages();
	}

	private updateHeader(): void {
		const header = this.element.querySelector('#chat-header');
		if (!header) return;

		if (!this.conversation) {
			header.innerHTML = `
				<div class="text-center text-secondary-500">
					<svg class="mx-auto h-12 w-12 text-secondary-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
					</svg>
					<p class="text-lg font-medium text-secondary-900">Select a conversation</p>
					<p class="text-sm text-secondary-500 mt-1">Choose a conversation from the sidebar to start chatting</p>
				</div>
			`;
			return;
		}

		const user = this.conversation.user;
		const isBlocked = this.isUserBlockedCallback?.(user.id) || false;
		const isOnline = this.isUserOnline(user.id);
		const onlineIndicator = this.createOnlineIndicator(isOnline);
		const onlineText = isOnline ? 'Online' : 'Offline';

		// Status section (for blocked indicator)
		const statusSection = isBlocked ? `
			<div class="mb-4 px-3 py-2 bg-red-50 border border-red-200 rounded-lg">
				<div class="flex items-center gap-2">
					<svg class="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636" />
					</svg>
					<span class="text-sm font-medium text-red-700">ブロック中</span>
				</div>
				<p class="text-xs text-red-600 mt-1">このユーザーをブロックしています</p>
			</div>
		` : '';

		const blockButtonTitle = isBlocked ? "Unblock User" : "Block User";
		const blockButtonClass = isBlocked
			? "p-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors"
			: "p-2 text-secondary-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors";
		const blockButtonIcon = isBlocked ? `
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
			</svg>
		` : `
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636" />
			</svg>
		`;

		// Clear header and rebuild safely
		header.innerHTML = '';
		
		// Add status section if blocked
		if (statusSection) {
			header.innerHTML = statusSection;
		}
		
		// Create main content container
		const mainContainer = document.createElement('div');
		mainContainer.className = 'flex items-center justify-between';
		
		// User info section
		const userInfoContainer = document.createElement('div');
		userInfoContainer.className = 'flex items-center gap-4';
		
		// Avatar container
		const avatarContainer = document.createElement('div');
		avatarContainer.className = 'relative';
		
		if (user.avatar) {
			const avatarImg = document.createElement('img');
			avatarImg.src = user.avatar;
			avatarImg.alt = 'Avatar';
			avatarImg.className = 'w-10 h-10 rounded-full object-cover border-2 border-white shadow-md';
			avatarContainer.appendChild(avatarImg);
		} else {
			const avatarDiv = document.createElement('div');
			avatarDiv.className = 'player-avatar';
			const displayText = user.displayName || user.email;
			// Safely decode and display the first character
			const decodedText = HtmlUtils.decodeHtmlEntities(displayText);
			avatarDiv.textContent = decodedText.charAt(0).toUpperCase();
			avatarContainer.appendChild(avatarDiv);
		}
		
		// Add online indicator safely
		const indicatorDiv = document.createElement('div');
		indicatorDiv.innerHTML = onlineIndicator;
		avatarContainer.appendChild(indicatorDiv);
		
		// User details
		const userDetails = document.createElement('div');
		
		// Name and status row
		const nameStatusRow = document.createElement('div');
		nameStatusRow.className = 'flex items-center gap-2';
		
		// User name
		const userName = document.createElement('h3');
		userName.className = 'text-lg font-semibold text-secondary-900';
		const displayText = user.displayName || user.email;
		userName.textContent = HtmlUtils.decodeHtmlEntities(displayText);
		
		// Status badge
		const statusBadge = document.createElement('span');
		statusBadge.className = `inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
			isOnline
				? 'bg-green-100 text-green-800 border border-green-200'
				: 'bg-gray-100 text-gray-600 border border-gray-200'
		}`;
		
		const statusDot = document.createElement('span');
		statusDot.className = `w-1.5 h-1.5 ${isOnline ? 'bg-green-500' : 'bg-gray-400'} rounded-full mr-1 ${isOnline ? 'animate-pulse' : ''}`;
		statusBadge.appendChild(statusDot);
		statusBadge.appendChild(document.createTextNode(onlineText));
		
		nameStatusRow.appendChild(userName);
		nameStatusRow.appendChild(statusBadge);
		
		// Email
		const userEmail = document.createElement('p');
		userEmail.className = 'text-sm text-secondary-500 mt-1';
		userEmail.textContent = user.email;
		
		userDetails.appendChild(nameStatusRow);
		userDetails.appendChild(userEmail);
		
		userInfoContainer.appendChild(avatarContainer);
		userInfoContainer.appendChild(userDetails);
		
		mainContainer.appendChild(userInfoContainer);
		
		// Action buttons container
		const actionsContainer = document.createElement('div');
		actionsContainer.className = 'flex items-center gap-2';
		
		// Game invite button
		const inviteButton = document.createElement('button');
		inviteButton.className = `p-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors ${isBlocked ? 'opacity-50 cursor-not-allowed' : ''}`;
		inviteButton.title = 'Invite to Game';
		inviteButton.disabled = isBlocked;
		inviteButton.innerHTML = `
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M17 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
			</svg>
		`;
		inviteButton.addEventListener('click', () => {
			const event = new CustomEvent('sendGameInvite', { detail: { receiverId: user.id }, bubbles: true });
			inviteButton.dispatchEvent(event);
		});
		
		// View profile button
		const profileButton = document.createElement('button');
		profileButton.className = 'p-2 text-secondary-500 hover:text-secondary-700 hover:bg-secondary-100 rounded-lg transition-colors';
		profileButton.title = 'View Profile';
		profileButton.innerHTML = `
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
			</svg>
		`;
		profileButton.addEventListener('click', () => {
			const event = new CustomEvent('viewProfile', { detail: { userId: user.id }, bubbles: true });
			profileButton.dispatchEvent(event);
		});
		
		// Block/Unblock button
		const blockButton = document.createElement('button');
		blockButton.className = blockButtonClass;
		blockButton.title = blockButtonTitle;
		blockButton.innerHTML = blockButtonIcon;
		blockButton.addEventListener('click', () => {
			const eventName = isBlocked ? 'unblockUser' : 'blockUser';
			const event = new CustomEvent(eventName, { detail: { userId: user.id }, bubbles: true });
			blockButton.dispatchEvent(event);
		});
		
		actionsContainer.appendChild(inviteButton);
		actionsContainer.appendChild(profileButton);
		actionsContainer.appendChild(blockButton);
		
		mainContainer.appendChild(actionsContainer);
		header.appendChild(mainContainer);
	}

	private updateInputState(): void {
		const isActive = !!this.conversation;
		const isBlocked = this.conversation && this.isUserBlockedCallback?.(this.conversation.user.id);
		const isInputEnabled = isActive && !isBlocked;

		this.messageInput.disabled = !isInputEnabled;

		const sendButton = this.element.querySelector('button[type="submit"]') as HTMLButtonElement;

		if (sendButton) sendButton.disabled = !isInputEnabled;

		if (!isActive) {
			this.messageInput.placeholder = 'Select a conversation to start chatting';
		} else if (isBlocked) {
			this.messageInput.placeholder = 'このユーザーはブロック中のため、メッセージを送信できません';
		} else {
			this.messageInput.placeholder = 'Type a message...';
		}
	}

	private renderMessages(): void {
		this.messagesContainer.innerHTML = '';
		this.messageComponents.clear();

		if (!this.conversation) {
			// Don't show anything in messages area when no conversation is selected
			return;
		}

		const isBlocked = this.isUserBlockedCallback?.(this.conversation.user.id) || false;

		// If blocked, show blocked state message
		if (isBlocked) {
			const blockedState = document.createElement('div');
			blockedState.className = 'flex-1 flex items-center justify-center text-secondary-500';
			blockedState.innerHTML = `
				<div class="text-center max-w-md mx-auto px-6 py-8">
					<div class="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
						<svg class="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636" />
						</svg>
					</div>
					<h3 class="text-lg font-medium text-secondary-900 mb-2">ユーザーをブロック中</h3>
					<p class="text-sm text-secondary-600 mb-4">この相手は現在ブロック中のため、過去のメッセージは表示されません。</p>
					<p class="text-xs text-secondary-500">ブロックを解除するには、右上のブロックボタンを押してください。</p>
				</div>
			`;
			this.messagesContainer.appendChild(blockedState);
			return;
		}

		if (this.conversation.messages.length === 0) {
			const emptyState = document.createElement('div');
			emptyState.className = 'flex-1 flex items-center justify-center text-secondary-500';
			emptyState.innerHTML = `
				<div class="text-center">
					<p class="text-lg font-medium text-secondary-900">No messages yet</p>
					<p class="text-sm text-secondary-500 mt-1">Start the conversation!</p>
				</div>
			`;
			this.messagesContainer.appendChild(emptyState);
			return;
		}

		// Sort messages by creation date
		const sortedMessages = [...this.conversation.messages].sort(
			(a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
		);

		sortedMessages.forEach(message => {
			const isOwnMessage = message.senderId === this.currentUserId;
			const messageComponent = new ChatMessage(message, isOwnMessage);

			this.messageComponents.set(message.id, messageComponent);
			this.messagesContainer.appendChild(messageComponent.getElement());
		});

		// Scroll to bottom
		this.scrollToBottom();
	}

	public addMessage(message: Message): void {
		if (!this.conversation || message.id in this.messageComponents) return;

		const isOwnMessage = message.senderId === this.currentUserId;
		const messageComponent = new ChatMessage(message, isOwnMessage);

		this.messageComponents.set(message.id, messageComponent);
		this.messagesContainer.appendChild(messageComponent.getElement());

		this.scrollToBottom();
	}

	public updateMessage(message: Message): void {
		const messageComponent = this.messageComponents.get(message.id);
		if (messageComponent) {
			messageComponent.update(message);
		}
	}

	private scrollToBottom(): void {
		this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
	}

	public onSendMessage(callback: (content: string) => void): void {
		this.sendMessageCallback = callback;
	}

	public setBlockStateCallback(callback: (userId: number) => boolean): void {
		this.isUserBlockedCallback = callback;
	}

	public getElement(): HTMLElement {
		return this.element;
	}

	public focus(): void {
		this.messageInput.focus();
	}
}
