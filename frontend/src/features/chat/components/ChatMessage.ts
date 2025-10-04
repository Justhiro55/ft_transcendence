import { Message } from '../types/index.js';
import { HtmlUtils } from '../../../shared/utils/htmlUtils.js';
import { Router } from '../../../app/router.js';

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
		// Special styling for game invites
		const isGameInvite = this.message.type === 'game_invite';
		messageContent.className = `max-w-xs lg:max-w-md px-4 py-3 rounded-lg shadow-sm ${
			isGameInvite
				? 'bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-300 text-secondary-900'
				: this.isOwnMessage
				? 'bg-primary-500 text-white'
				: 'bg-white border border-secondary-200 text-secondary-900'
		}`;

		// Game invite header with icon
		if (this.message.type === 'game_invite') {
			const gameInviteHeader = document.createElement('div');
			gameInviteHeader.className = 'flex items-center gap-2 mb-2 pb-2 border-b border-green-200';
			gameInviteHeader.innerHTML = `
				<svg class="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
				</svg>
				<span class="text-sm font-semibold text-green-700">🎮 ゲーム招待</span>
			`;
			messageContent.appendChild(gameInviteHeader);
		}

		// Message content
		const contentP = document.createElement('p');
		contentP.className = 'break-words text-sm leading-relaxed';

		const safeContent = HtmlUtils.decodeHtmlEntities(this.message.content);

		if (this.message.type === "game_invite") {
			const urlMatch = safeContent.match(/https?:\/\/[^\s]+/);
			if (urlMatch) {
				const beforeUrl = safeContent.substring(0, safeContent.indexOf(urlMatch[0]));
				const afterUrl = safeContent.substring(safeContent.indexOf(urlMatch[0]) + urlMatch[0].length);

				if (beforeUrl) {
					contentP.appendChild(document.createTextNode(beforeUrl));
				}

				const safeUrl = HtmlUtils.validateUrl(urlMatch[0]);
				if (safeUrl) {
					const link = document.createElement('a');
					link.href = safeUrl;
					link.textContent = urlMatch[0];
					link.className = "text-blue-600 underline cursor-pointer";
					
					// Check if it's an internal link for SPA navigation
					const url = new URL(safeUrl, window.location.origin);
					if (url.origin === window.location.origin && url.pathname.startsWith('/game/invite/')) {
						// Prevent default link behavior and use SPA navigation
						link.addEventListener('click', (e) => {
							e.preventDefault();
							Router.getInstance().navigate(url.pathname);
						});
					} else {
						link.target = "_self";
					}
					
					contentP.appendChild(link);
				} else {
					contentP.appendChild(document.createTextNode(urlMatch[0]));
				}

				if (afterUrl) {
					contentP.appendChild(document.createTextNode(afterUrl));
				}
			} else {
				contentP.textContent = safeContent;
			}
		} else {
			contentP.textContent = safeContent;
		}
		messageContent.appendChild(contentP);

		const metaContainer = document.createElement('div');
		metaContainer.className = `flex items-center justify-between mt-2 gap-2`;

		const timestamp = document.createElement('div');
		timestamp.className = `text-xs ${
			this.isOwnMessage ? 'text-primary-100' : 'text-secondary-500'
		}`;
		timestamp.textContent = this.formatTime(this.message.createdAt);
		metaContainer.appendChild(timestamp);

		if (this.isOwnMessage) {
			const readIndicator = document.createElement('div');
			readIndicator.className = 'text-xs text-primary-100 flex items-center gap-1';
			metaContainer.appendChild(readIndicator);
		}

		messageContent.appendChild(metaContainer);

		if (this.message.type === 'game_invite') {
			this.addGameInviteActions(messageContent);
		}

		messageDiv.appendChild(messageContent);
		return messageDiv;
	}

	private addGameInviteActions(container: HTMLElement): void {
		// Game invite actions removed - links in messages are now sufficient
		// Users can click the invitation link directly instead of using buttons
	}

	private handleGameInvite(action: 'accept' | 'decline'): void {
		// Method removed - no longer needed as we rely on URL links for game invites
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
