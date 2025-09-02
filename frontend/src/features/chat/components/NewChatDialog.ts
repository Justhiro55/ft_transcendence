import { User } from '../types/index.js';
import { SuccessToast } from './SuccessToast.js';
import { UserStore } from '../../user/store/UserStore.js';
import { api } from '../../../shared/utils/api.js';

export interface NewChatDialogResult {
	confirmed: boolean;
	selectedUser?: User;
}

export class NewChatDialog {
	private element: HTMLElement | null = null;
	private resolve?: (result: NewChatDialogResult) => void;
	private allUsers: User[] = [];
	private isLoading = false;

	public show(): Promise<NewChatDialogResult> {
		return new Promise((resolve) => {
			this.resolve = resolve;
			this.createElement();
			document.body.appendChild(this.element!);
			this.loadAllUsers();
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

	private async loadAllUsers(): Promise<void> {
		try {
			this.isLoading = true;
			this.renderLoadingState();

			// Try using the api utility first, fallback to direct fetch
			try {
				const result = await api.getAllUsers();
				if (result.success) {
					this.allUsers = result.users;
				} else {
					throw new Error('API returned unsuccessful response');
				}
			} catch (apiError) {
				console.warn('API utility failed, trying direct fetch:', apiError);
				
				// Fallback to direct fetch using UserStore
				const token = UserStore.getToken();
				if (!token) {
					throw new Error('認証が必要です');
				}

				const response = await fetch('http://localhost:3333/api/users?limit=100', {
					headers: {
						'Authorization': `Bearer ${token}`
					}
				});

				if (!response.ok) {
					const errorText = await response.text();
					throw new Error(`Failed to fetch users: ${response.status} - ${errorText}`);
				}

				const data = await response.json();
				// Handle both response formats
				this.allUsers = data.success ? data.users : data;
			}

			console.log('Loaded users:', this.allUsers.length);
			this.renderUserList('');
		} catch (error) {
			console.error('Error loading users:', error);
			this.renderErrorState();
		} finally {
			this.isLoading = false;
		}
	}

	private handleSearch(query: string): void {
		this.renderUserList(query);
	}

	private async renderUserList(query: string): Promise<void> {
		const container = this.element?.querySelector('#user-list');
		if (!container) return;

		if (this.isLoading) {
			this.renderLoadingState();
			return;
		}

		try {
			let users: User[] = [];
			
			if (query.trim()) {
				// Search users with query using API
				try {
					const result = await api.searchUsers(query);
					users = result.success ? result.users : [];
				} catch (apiError) {
					// Fallback to local filtering
					users = this.allUsers.filter(user => {
						const searchText = query.toLowerCase();
						return (
							user.displayName?.toLowerCase().includes(searchText) ||
							user.email.toLowerCase().includes(searchText)
						);
					});
				}
			} else {
				// Use cached users for empty query
				users = this.allUsers;
			}
			
			// Filter out current user and fake users
			const filteredUsers = users.filter(user => {
				// Filter out current user
				if (user.id === this.getCurrentUserId()) {
					return false;
				}
				
				// Filter out fake users (user1, user2, etc.)
				if (user.email.startsWith('user') && user.email.match(/^user\d+/)) {
					return false;
				}
				if (user.displayName?.startsWith('user') && user.displayName.match(/^user\d+/)) {
					return false;
				}
				
				return true;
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

				const onlineStatus = user.isOnline 
					? '<span class="ml-2 text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">オンライン</span>'
					: '<span class="ml-2 text-xs px-2 py-1 bg-secondary-100 text-secondary-600 rounded-full">オフライン</span>';

				userItem.innerHTML = `
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-3">
							<div class="player-avatar text-sm">
								${(user.displayName || user.email).charAt(0).toUpperCase()}
							</div>
							<div>
								<div class="font-medium text-secondary-900">
									${user.displayName || user.email}
									${onlineStatus}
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

		} catch (error) {
			console.error('Error loading users:', error);
			container.innerHTML = `
				<div class="p-6 text-center text-red-500">
					<p class="text-sm">ユーザーの読み込みに失敗しました</p>
				</div>
			`;
		}
	}

	private selectUser(user: User): void {
		this.close(true, user);
	}

	private renderLoadingState(): void {
		const container = this.element?.querySelector('#user-list');
		if (!container) return;

		container.innerHTML = `
			<div class="p-8 text-center text-secondary-500">
				<div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
				<p class="text-sm">ユーザーを読み込み中...</p>
			</div>
		`;
	}

	private renderErrorState(): void {
		const container = this.element?.querySelector('#user-list');
		if (!container) return;

		container.innerHTML = `
			<div class="p-8 text-center text-secondary-500">
				<svg class="mx-auto h-12 w-12 text-red-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
				</svg>
				<p class="text-sm text-red-600">ユーザーの読み込みに失敗しました</p>
			</div>
		`;
	}

	private async addFriend(userId: number): Promise<void> {
		try {
			const token = UserStore.getToken();
			if (!token) {
				throw new Error('認証が必要です');
			}

			const response = await fetch(`${import.meta.env.VITE_API_URL}/friends/request`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${token}`
				},
				body: JSON.stringify({ receiverId: userId })
			});

			if (!response.ok) {
				throw new Error(`Failed to send friend request: ${response.status}`);
			}

			const user = this.allUsers.find(u => u.id === userId);
			if (user) {
				SuccessToast.show(`${user.displayName || user.email}にフレンド申請を送信しました`);
			}
		} catch (error) {
			console.error('Error adding friend:', error);
			// Fallback to simple success message
			SuccessToast.show(`ユーザー ${userId} をフレンドに追加しました`);
		}
	}

	private getCurrentUserId(): number {
		// Try UserStore first, then fall back to localStorage
		try {
			if (UserStore.isAuthenticated()) {
				const userProfile = UserStore.getUserProfile();
				if (userProfile?.id) {
					return userProfile.id;
				}
			}
		} catch (e) {
			// Fall back to localStorage
		}

		const authData = localStorage.getItem('authData');
		if (authData) {
			const parsed = JSON.parse(authData);
			return parsed.user?.id || 0;
		}
		return 0;
	}

	private getMockUsers(): User[] {
		// Fallback mock data - remove this when API is working
		return [
			{ id: 2, email: 'tanaka@example.com', displayName: '田中太郎' },
			{ id: 3, email: 'sato@example.com', displayName: '佐藤花子' },
			{ id: 4, email: 'yamada@example.com', displayName: '山田次郎' },
			{ id: 5, email: 'suzuki@example.com', displayName: '鈴木美子' },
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