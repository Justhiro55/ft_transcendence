import { User } from '../types/index.js';
import { SuccessToast } from './SuccessToast.js';
import { ErrorToast } from './ErrorToast.js';
import { UserStore } from '../../user/store/UserStore.js';
import { FriendStore } from '../store/FriendStore.js';

export interface NewChatDialogResult {
	confirmed: boolean;
	selectedUser?: User;
}

export class NewChatDialog {
	private element: HTMLElement | null = null;
	private resolve?: (result: NewChatDialogResult) => void;
	private allUsers: User[] = [];
	private isLoading = false;
	private friendStore?: FriendStore;

	public setFriendStore(friendStore: FriendStore): void {
		this.friendStore = friendStore;
	}

	public show(): Promise<NewChatDialogResult> {
		return new Promise(async (resolve) => {
			this.resolve = resolve;
			this.createElement();
			document.body.appendChild(this.element!);

			// Ensure friends list is loaded before showing users
			if (this.friendStore) {
				await this.friendStore.loadFriends();
			}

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

			const token = UserStore.getToken();
			console.log('UserStore token:', token ? 'exists' : 'null');
			console.log('UserStore isAuthenticated:', UserStore.isAuthenticated());

			if (!token) {
				throw new Error('認証が必要です');
			}

			const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/users?limit=100`, {
				headers: {
					'Authorization': `Bearer ${token}`
				}
			});

			console.log('Response status:', response.status);
			console.log('Response ok:', response.ok);

			if (!response.ok) {
				const errorText = await response.text();
				console.log('Error response:', errorText);
				throw new Error(`Failed to fetch users: ${response.status} - ${errorText}`);
			}

			const responseText = await response.text();
			console.log('Response text preview:', responseText.substring(0, 200));

			try {
				this.allUsers = JSON.parse(responseText);
			} catch (parseError) {
				console.error('JSON parse error:', parseError);
				console.log('Full response:', responseText);
				throw new Error('APIレスポンスが無効なJSONです');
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
			// Get current user info to exclude self
			const currentUser = UserStore.getCurrentUser();
			const currentUserId = currentUser?.id;

			// Filter users based on query and exclude fake users
			const filteredUsers = this.allUsers.filter(user => {
				// Filter out current user (can't add yourself as friend)
				if (currentUserId && user.id === Number(currentUserId)) {
					return false;
				}

				// Filter out fake users (user1, user2, etc.)
				if (user.email.startsWith('user') && user.email.match(/^user\d+/)) {
					return false;
				}
				if (user.displayName?.startsWith('user') && user.displayName.match(/^user\d+/)) {
					return false;
				}

				// Apply search filter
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

				// Check if user is already a friend
				const isFriend = this.friendStore?.isFriend(user.id) || false;
				console.log(`[NewChatDialog] User ${user.id} (${user.displayName || user.email}) - isFriend: ${isFriend}`);

				// Generate appropriate button based on friend status
				const friendButton = isFriend
					? `<span class="px-3 py-1 text-xs bg-green-600 text-white rounded cursor-not-allowed">
						 ✓ フレンド
					   </span>`
					: `<button
						 class="px-3 py-1 text-xs bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors add-friend-btn"
						 data-user-id="${user.id}"
					   >
						 フレンド追加
					   </button>`;

				const itemContainer = document.createElement('div');
				itemContainer.className = 'flex items-center justify-between';
				
				const userInfoContainer = document.createElement('div');
				userInfoContainer.className = 'flex items-center gap-3';
				
				if (user.avatar) {
					const avatarImg = document.createElement('img');
					avatarImg.src = user.avatar;
					avatarImg.alt = 'Avatar';
					avatarImg.className = 'w-10 h-10 rounded-full object-cover border-2 border-white shadow-md';
					userInfoContainer.appendChild(avatarImg);
				} else {
					const avatarDiv = document.createElement('div');
					avatarDiv.className = 'player-avatar text-sm';
					avatarDiv.textContent = (user.displayName || user.email).charAt(0).toUpperCase();
					userInfoContainer.appendChild(avatarDiv);
				}
				
				const textInfo = document.createElement('div');
				
				const nameDiv = document.createElement('div');
				nameDiv.className = 'font-medium text-secondary-900';
				nameDiv.textContent = user.displayName || user.email;
				textInfo.appendChild(nameDiv);
				
				const emailDiv = document.createElement('div');
				emailDiv.className = 'text-sm text-secondary-500';
				emailDiv.textContent = user.email;
				textInfo.appendChild(emailDiv);
				
				userInfoContainer.appendChild(textInfo);
				itemContainer.appendChild(userInfoContainer);
				
				const buttonContainer = document.createElement('div');
				buttonContainer.innerHTML = friendButton;
				itemContainer.appendChild(buttonContainer);
				
				userItem.appendChild(itemContainer);

				// Add event listener for add friend button only if not already friends
				if (!isFriend) {
					const addFriendBtn = userItem.querySelector('.add-friend-btn') as HTMLButtonElement;
					if (addFriendBtn) {
						addFriendBtn.onclick = (e) => {
							e.stopPropagation();
							this.handleAddFriend(user.id, addFriendBtn);
						};
					}
				}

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

	private async handleAddFriend(userId: number, button: HTMLButtonElement): Promise<void> {
		if (!this.friendStore) {
			alert('フレンド機能が利用できません');
			return;
		}

		// Find user details for logging
		const user = this.allUsers.find(u => u.id === userId);
		const userEmail = user?.email || 'unknown';

		console.log(`[NewChatDialog] handleAddFriend called for userId: ${userId}, email: ${userEmail}`);
		console.log(`[NewChatDialog] User details:`, user);

		// Check if already friend before attempting to add
		const isAlreadyFriend = this.friendStore.isFriend(userId);
		console.log(`[NewChatDialog] Pre-add friend check - isAlreadyFriend: ${isAlreadyFriend}`);

		if (isAlreadyFriend) {
			console.log(`[NewChatDialog] User ${userId} (${userEmail}) is already a friend, skipping add request`);
			button.textContent = '✓ フレンド';
			button.className = 'px-3 py-1 text-xs bg-green-600 text-white rounded cursor-not-allowed';
			button.disabled = true;
			return;
		}

		// Disable button during request
		button.disabled = true;
		button.textContent = '追加中...';

		try {
			console.log(`[NewChatDialog] Calling friendStore.addFriend for userId: ${userId} (${userEmail})`);
			const success = await this.friendStore.addFriend(userId);

			if (success) {
				button.textContent = '✓ フレンド';
				button.className = 'px-3 py-1 text-xs bg-green-600 text-white rounded cursor-not-allowed';
				button.disabled = true;

				// Show success toast
				SuccessToast.show('フレンドを追加しました！');

				// Remove click handler since user is now a friend
				button.onclick = null;
			} else {
				throw new Error('フレンドの追加に失敗しました');
			}
		} catch (error) {
			console.error(`[NewChatDialog] Error adding friend userId: ${userId} (${userEmail})`, error);
			console.error(`[NewChatDialog] Error details:`, {
				name: error instanceof Error ? error.name : 'Unknown',
				message: error instanceof Error ? error.message : String(error),
				stack: error instanceof Error ? error.stack : 'No stack trace'
			});

			// Handle specific error messages
			const errorMessage = error instanceof Error ? error.message : 'フレンドの追加に失敗しました';

			if (errorMessage.includes('already friends')) {
				console.log(`[NewChatDialog] Already friends error for userId: ${userId} (${userEmail})`);
				ErrorToast.show('このユーザーは既にフレンドです。');
				// Change button to show friend status
				button.textContent = '✓ フレンド';
				button.className = 'px-3 py-1 text-xs bg-green-600 text-white rounded cursor-not-allowed';
				button.disabled = true;
			} else {
				console.log(`[NewChatDialog] Other error for userId: ${userId} (${userEmail}): ${errorMessage}`);
				ErrorToast.show(`フレンドの追加に失敗しました: ${errorMessage}`);
				// Reset button state
				button.disabled = false;
				button.textContent = 'フレンド追加';
			}
		}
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
			const user = this.allUsers.find(u => u.id === userId);
			if (user) {
				console.log('Mock: Adding friend instantly', user);

				// Create mock friend addition event
				const friendAddedEvent = new CustomEvent('friendAdded', {
					detail: {
						friend: {
							id: userId,
							email: user.email,
							displayName: user.displayName,
							isOnline: Math.random() > 0.5, // Random online status
							lastSeen: new Date()
						}
					}
				});

				document.dispatchEvent(friendAddedEvent);
				SuccessToast.show(`${user.displayName || user.email}をフレンドに追加しました`);
			}
		} catch (error) {
			console.error('Error adding friend:', error);
		}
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
