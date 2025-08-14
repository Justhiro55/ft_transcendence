import { ChatConversation, Message } from '../types/index.js';
import { ChatMessage } from './ChatMessage.js';

export class ChatWindow {
	private element: HTMLElement;
	private messagesContainer!: HTMLElement;
	private messageInput!: HTMLInputElement;
	private conversation: ChatConversation | null = null;
	private messageComponents: Map<string, ChatMessage> = new Map();
	private sendMessageCallback?: (content: string) => void;
	private currentUserId: number = 1; // This should come from auth store

	constructor() {
	this.element = this.createElement();
	this.getCurrentUserId();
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
		this.conversation = conversation;
		this.updateHeader();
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
		
		header.innerHTML = `
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-4">
					<div class="relative">
						<div class="player-avatar">
							${(user.displayName || user.email).charAt(0).toUpperCase()}
						</div>
					</div>
					<div>
						<h3 class="text-lg font-semibold text-secondary-900">
							${user.displayName || user.email}
						</h3>
						<p class="text-sm text-secondary-500">
							${user.email}
						</p>
					</div>
				</div>
				<div class="flex items-center gap-2">
					<button 
						class="p-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors"
						title="Invite to Game"
						onclick="this.dispatchEvent(new CustomEvent('sendGameInvite', { detail: { receiverId: ${user.id} }, bubbles: true }))"
					>
						<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M17 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
						</svg>
					</button>
					<button 
						class="p-2 text-secondary-500 hover:text-secondary-700 hover:bg-secondary-100 rounded-lg transition-colors"
						title="View Profile"
						onclick="this.dispatchEvent(new CustomEvent('viewProfile', { detail: { userId: ${user.id} }, bubbles: true }))"
					>
						<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
						</svg>
					</button>
					<button 
						class="p-2 text-secondary-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
						title="Block User"
						onclick="this.dispatchEvent(new CustomEvent('blockUser', { detail: { userId: ${user.id} }, bubbles: true }))"
					>
						<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636" />
						</svg>
					</button>
				</div>
			</div>
		`;
	}

	private updateInputState(): void {
		const isActive = !!this.conversation;
		this.messageInput.disabled = !isActive;
		
		const sendButton = this.element.querySelector('button[type="submit"]') as HTMLButtonElement;
		
		if (sendButton) sendButton.disabled = !isActive;

		if (isActive) {
			this.messageInput.placeholder = 'Type a message...';
		} else {
			this.messageInput.placeholder = 'Select a conversation to start chatting';
		}
	}

	private renderMessages(): void {
		this.messagesContainer.innerHTML = '';
		this.messageComponents.clear();

		if (!this.conversation) {
			// Don't show anything in messages area when no conversation is selected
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

	public getElement(): HTMLElement {
		return this.element;
	}

	public focus(): void {
		this.messageInput.focus();
	}
}