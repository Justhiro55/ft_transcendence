import { Message } from '../types/index.js';

export class ChatMessage {
	private element: HTMLElement;

	constructor(
		private message: Message,
		private isOwnMessage: boolean
	) {
		this.element = this.createElement();
	}

	private createElement(): HTMLElement {
		const messageDiv = document.createElement('div');
		messageDiv.className = `flex mb-4 ${this.isOwnMessage ? 'justify-end' : 'justify-start'}`;

		const messageContent = document.createElement('div');
		messageContent.className = `max-w-xs lg:max-w-md px-4 py-3 rounded-lg shadow-sm ${
			this.isOwnMessage
				? 'bg-primary-500 text-white'
				: 'bg-white border border-secondary-200 text-secondary-900'
		}`;

		// Message content
		const contentP = document.createElement('p');
		contentP.className = 'break-words text-sm leading-relaxed';
		if (this.message.type === "game_invite") {
			const urlMatch = this.message.content.match(/https?:\/\/[^\s]+/);
			if (urlMatch) {
				const [before, url] = this.message.content.split(urlMatch[0]);
				contentP.innerHTML = `${before}<a href="${urlMatch[0]}" target="_self" class="text-blue-600 underline">${urlMatch[0]}</a>`;
			} else {
				contentP.textContent = this.message.content;
			}
		} else {
			contentP.textContent = this.message.content;
		}
		messageContent.appendChild(contentP);

		// Timestamp and read status container
		const metaContainer = document.createElement('div');
		metaContainer.className = `flex items-center justify-between mt-2 gap-2`;

		// Timestamp
		const timestamp = document.createElement('div');
		timestamp.className = `text-xs ${
			this.isOwnMessage ? 'text-primary-100' : 'text-secondary-500'
		}`;
		timestamp.textContent = this.formatTime(this.message.createdAt);
		metaContainer.appendChild(timestamp);

		// Read indicator for own messages
		if (this.isOwnMessage) {
			const readIndicator = document.createElement('div');
			readIndicator.className = 'text-xs text-primary-100 flex items-center gap-1';
			metaContainer.appendChild(readIndicator);
		}

		messageContent.appendChild(metaContainer);

		// Game invite handling
		if (this.message.type === 'game_invite') {
			this.addGameInviteActions(messageContent);
		}

		messageDiv.appendChild(messageContent);
		return messageDiv;
	}

	private addGameInviteActions(container: HTMLElement): void {
		const actionsDiv = document.createElement('div');
		actionsDiv.className = 'mt-3 pt-3 border-t border-primary-400/20 flex gap-2';

		if (!this.isOwnMessage) {
			// Accept button
			const acceptBtn = document.createElement('button');
			acceptBtn.className = 'btn bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1 rounded-md transition-colors';
			acceptBtn.innerHTML = `
				<svg class="w-3 h-3 mr-1 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
				</svg>
				Accept
			`;
			acceptBtn.onclick = () => this.handleGameInvite('accept');

			// Decline button
			const declineBtn = document.createElement('button');
			declineBtn.className = 'btn bg-red-600 hover:bg-red-700 text-white text-xs px-3 py-1 rounded-md transition-colors';
			declineBtn.innerHTML = `
				<svg class="w-3 h-3 mr-1 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
				</svg>
				Decline
			`;
			declineBtn.onclick = () => this.handleGameInvite('decline');

			actionsDiv.appendChild(acceptBtn);
			actionsDiv.appendChild(declineBtn);
		} else {
			// Show status for sent invites
			const statusDiv = document.createElement('div');
			statusDiv.className = 'text-xs text-primary-100 flex items-center gap-1';
			statusDiv.innerHTML = `
				<svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
				</svg>
				<span>Game invite sent</span>
			`;
			actionsDiv.appendChild(statusDiv);
		}

		container.appendChild(actionsDiv);
	}

	private handleGameInvite(action: 'accept' | 'decline'): void {
		// This would typically interact with a game service
		console.log(`Game invite ${action}ed:`, this.message.gameInviteId);

		// Dispatch custom event for game invite response
		const event = new CustomEvent('gameInviteResponse', {
			detail: {
				action,
				inviteId: this.message.gameInviteId,
				senderId: this.message.senderId
			}
		});
		document.dispatchEvent(event);
	}

	private formatTime(date: Date): string {
		const now = new Date();
		const messageDate = new Date(date);
		const diffMs = now.getTime() - messageDate.getTime();
		const diffMinutes = Math.floor(diffMs / (1000 * 60));
		const diffHours = Math.floor(diffMinutes / 60);
		const diffDays = Math.floor(diffHours / 24);

		if (diffMinutes < 1) {
			return 'Just now';
		} else if (diffMinutes < 60) {
			return `${diffMinutes}m ago`;
		} else if (diffHours < 24) {
			return `${diffHours}h ago`;
		} else if (diffDays === 1) {
			return 'Yesterday';
		} else if (diffDays < 7) {
			return `${diffDays}d ago`;
		} else {
			return messageDate.toLocaleDateString();
		}
	}

	public getElement(): HTMLElement {
		return this.element;
	}

	public update(message: Message): void {
		this.message = message;
		const newElement = this.createElement();
		this.element.replaceWith(newElement);
		this.element = newElement;
	}
}
