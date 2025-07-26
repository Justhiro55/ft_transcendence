import { ChatConversation } from '../types/index.js';

export class ConversationList {
	private element: HTMLElement;
	private conversations: ChatConversation[] = [];
	private onConversationSelect?: (userId: number) => void;

	constructor() {
		this.element = this.createElement();
	}

	private createElement(): HTMLElement {
		const container = document.createElement('div');
		container.className = 'h-full flex flex-col';

		// Conversations list
		const listContainer = document.createElement('div');
		listContainer.className = 'flex-1 overflow-y-auto p-2';
		listContainer.id = 'conversations-list';
		container.appendChild(listContainer);

		return container;
	}

	public updateConversations(conversations: ChatConversation[]): void {
		this.conversations = conversations;
		this.renderConversations(conversations);
	}

	private renderConversations(conversations: ChatConversation[]): void {
		const listContainer = this.element.querySelector('#conversations-list');
		if (!listContainer) return;

		listContainer.innerHTML = '';

		if (conversations.length === 0) {
			const emptyState = document.createElement('div');
			emptyState.className = 'p-6 text-center text-secondary-500';
			emptyState.innerHTML = `
				<div class="text-center">
					<svg class="mx-auto h-12 w-12 text-secondary-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
					</svg>
					<p class="text-sm font-medium text-secondary-900">No conversations yet</p>
					<p class="text-xs text-secondary-500 mt-1">Start chatting with other players!</p>
				</div>
			`;
			listContainer.appendChild(emptyState);
			return;
		}

		conversations.forEach(conversation => {
			const conversationElement = this.createConversationElement(conversation);
			listContainer.appendChild(conversationElement);
		});
	}

	private createConversationElement(conversation: ChatConversation): HTMLElement {
		const div = document.createElement('div');
		div.className = 'player-card mb-2 hover:bg-secondary-50 cursor-pointer transition-colors border border-secondary-200 hover:border-primary-300';
		div.onclick = () => this.onConversationSelect?.(conversation.userId);

		// User avatar and online status
		const avatarContainer = document.createElement('div');
		avatarContainer.className = 'relative flex-shrink-0';

		const avatar = document.createElement('div');
		avatar.className = 'player-avatar';
		avatar.textContent = (conversation.user.displayName || conversation.user.email).charAt(0).toUpperCase();
		avatarContainer.appendChild(avatar);


		// User info
		const userInfo = document.createElement('div');
		userInfo.className = 'flex-1 min-w-0';

		// Header with name and timestamp
		const header = document.createElement('div');
		header.className = 'flex items-center justify-between mb-1';

		const userName = document.createElement('span');
		userName.className = 'font-medium text-secondary-900 truncate';
		userName.textContent = conversation.user.displayName || conversation.user.email;

		const timeAndBadge = document.createElement('div');
		timeAndBadge.className = 'flex items-center gap-2';

		if (conversation.lastMessage) {
			const timestamp = document.createElement('span');
			timestamp.className = 'text-xs text-secondary-500';
			timestamp.textContent = this.formatTime(conversation.lastMessage.createdAt);
			timeAndBadge.appendChild(timestamp);
		}


		header.appendChild(userName);
		header.appendChild(timeAndBadge);
		userInfo.appendChild(header);

		// Last message preview
		if (conversation.lastMessage) {
			const messagePreview = document.createElement('div');
			messagePreview.className = 'text-sm text-secondary-600 truncate';
			
			let previewText = conversation.lastMessage.content;
			let icon = '';
			
			if (conversation.lastMessage.type === 'game_invite') {
				previewText = 'Game invitation';
				icon = '🎮 ';
			} else if (conversation.lastMessage.type === 'tournament_notification') {
				previewText = 'Tournament notification';
				icon = '🏆 ';
			}
			
			messagePreview.innerHTML = `${icon}<span class="truncate">${previewText}</span>`;
			userInfo.appendChild(messagePreview);
		}

		div.appendChild(avatarContainer);
		div.appendChild(userInfo);

		return div;
	}

	private formatTime(date: Date): string {
		const now = new Date();
		const messageDate = new Date(date);
		const diffMs = now.getTime() - messageDate.getTime();
		const diffMinutes = Math.floor(diffMs / (1000 * 60));
		const diffHours = Math.floor(diffMinutes / 60);
		const diffDays = Math.floor(diffHours / 24);

		if (diffMinutes < 1) {
			return 'now';
		} else if (diffMinutes < 60) {
			return `${diffMinutes}m`;
		} else if (diffHours < 24) {
			return `${diffHours}h`;
		} else if (diffDays === 1) {
			return 'yesterday';
		} else if (diffDays < 7) {
			return `${diffDays}d`;
		} else {
			return messageDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
		}
	}

	public onConversationSelected(callback: (userId: number) => void): void {
		this.onConversationSelect = callback;
	}

	public getElement(): HTMLElement {
		return this.element;
	}
}