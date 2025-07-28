import { User } from '../types/index.js';
import { SuccessToast } from './SuccessToast.js';

export interface NewChatDialogResult {
	confirmed: boolean;
	selectedUser?: User;
}

export class NewChatDialog {
	private element: HTMLElement | null = null;
	private resolve?: (result: NewChatDialogResult) => void;

	public show(): Promise<NewChatDialogResult> {
		return new Promise((resolve) => {
			this.resolve = resolve;
			this.createElement();
			document.body.appendChild(this.element!);
		});
	}

	private createElement(): void {
		// Modal backdrop
		this.element = document.createElement('div');
		this.element.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';

		// Modal content
		const modal = document.createElement('div');
		modal.className = 'bg-white rounded-lg shadow-xl max-w-md w-full mx-4';

		// Header
		const header = document.createElement('div');
		header.className = 'p-6 border-b border-secondary-200';
		header.innerHTML = `
			<h3 class="text-lg font-semibold text-secondary-900">新しいチャットを開始</h3>
			<p class="text-sm text-secondary-500 mt-1">チャットしたいユーザーを選択してください</p>
		`;

		// Search input
		const searchContainer = document.createElement('div');
		searchContainer.className = 'p-6';

		const searchInput = document.createElement('input');
		searchInput.type = 'text';
		searchInput.placeholder = 'ユーザー名またはメールアドレスで検索...';
		searchInput.className = 'form-input w-full';
		searchInput.oninput = () => this.handleSearch(searchInput.value);

		searchContainer.appendChild(searchInput);

		// User list
		const userListContainer = document.createElement('div');
		userListContainer.className = 'max-h-60 overflow-y-auto border-t border-secondary-200';
		userListContainer.id = 'user-list';

		// Load initial users
		this.renderUserList('');

		// Footer
		const footer = document.createElement('div');
		footer.className = 'p-6 border-t border-secondary-200 flex justify-end gap-3';

		const cancelButton = document.createElement('button');
		cancelButton.className = 'btn btn-secondary';
		cancelButton.textContent = 'キャンセル';
		cancelButton.onclick = () => this.close(false);

		footer.appendChild(cancelButton);

		// Assemble modal
		modal.appendChild(header);
		modal.appendChild(searchContainer);
		modal.appendChild(userListContainer);
		modal.appendChild(footer);

		this.element.appendChild(modal);

		// Close on backdrop click
		this.element.onclick = (e) => {
			if (e.target === this.element) {
				this.close(false);
			}
		};

		// Focus search input
		setTimeout(() => searchInput.focus(), 100);

		// Set up global friend function
		(window as any).addFriend = this.addFriend.bind(this);
	}

	private handleSearch(query: string): void {
		this.renderUserList(query);
	}

	private renderUserList(query: string): void {
		const container = this.element?.querySelector('#user-list');
		if (!container) return;

		// Get mock users
		const mockUsers = this.getMockUsers();

		// Filter users based on query
		const filteredUsers = mockUsers.filter(user => {
			const searchText = query.toLowerCase();
			return (
				user.displayName?.toLowerCase().includes(searchText) ||
				user.email.toLowerCase().includes(searchText)
			);
		});

		container.innerHTML = '';

		if (filteredUsers.length === 0) {
			const emptyState = document.createElement('div');
			emptyState.className = 'p-6 text-center text-secondary-500';
			emptyState.innerHTML = `
				<svg class="mx-auto h-12 w-12 text-secondary-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
				</svg>
				<p class="text-sm">ユーザーが見つかりませんでした</p>
			`;
			container.appendChild(emptyState);
			return;
		}

		filteredUsers.forEach(user => {
			const userItem = document.createElement('div');
			userItem.className = 'p-4 hover:bg-secondary-50 cursor-pointer border-b border-secondary-100 last:border-b-0';
			userItem.onclick = () => this.selectUser(user);

			userItem.innerHTML = `
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-3">
						<div class="player-avatar text-sm">
							${(user.displayName || user.email).charAt(0).toUpperCase()}
						</div>
						<div>
							<div class="font-medium text-secondary-900">
								${user.displayName || user.email}
								<span class="ml-2 text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">オンライン</span>
							</div>
							<div class="text-sm text-secondary-500">
								${user.email}
							</div>
						</div>
					</div>
					<button 
						class="px-3 py-1 text-xs bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
						onclick="event.stopPropagation(); window.addFriend(${user.id})"
					>
						フレンド追加
					</button>
				</div>
			`;

			container.appendChild(userItem);
		});
	}

	private selectUser(user: User): void {
		this.close(true, user);
	}

	private addFriend(userId: number): void {
		// Mock friend addition - in real implementation, this would call API
		console.log('Adding friend:', userId);
		const user = this.getMockUsers().find(u => u.id === userId);
		if (user) {
			SuccessToast.show(`${user.displayName || user.email}をフレンドに追加しました`);
		}
	}

	private getMockUsers(): User[] {
		return [
			{ id: 2, email: 'tanaka@example.com', displayName: '田中太郎' },
			{ id: 3, email: 'sato@example.com', displayName: '佐藤花子' },
			{ id: 4, email: 'yamada@example.com', displayName: '山田次郎' },
			{ id: 5, email: 'suzuki@example.com', displayName: '鈴木美子' },
			{ id: 6, email: 'watanabe@example.com', displayName: '渡辺健一' },
			{ id: 7, email: 'kobayashi@example.com', displayName: '小林みどり' },
		];
	}

	private close(confirmed: boolean, selectedUser?: User): void {
		if (this.element && document.body.contains(this.element)) {
			document.body.removeChild(this.element);
		}
		
		// Clean up global function
		delete (window as any).addFriend;
		
		if (this.resolve) {
			this.resolve({ confirmed, selectedUser });
			this.resolve = undefined;
		}
	}
}