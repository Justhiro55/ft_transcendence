import { Friend, FriendStore } from '../store/FriendStore.js';
import { ErrorToast } from './ErrorToast.js';

export class FriendsList {
  private element: HTMLElement;
  private friends: Friend[] = [];
  private onStartChat?: (userId: number) => void;
  private friendStore?: FriendStore;

  constructor() {
    this.element = this.createElement();
    this.initializeEmptyState();
  }

  private createElement(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'h-full flex flex-col overflow-hidden';
    return container;
  }

  private initializeEmptyState(): void {
    this.friends = [];
    this.render();
  }

  public setOnStartChat(callback: (userId: number) => void): void {
    this.onStartChat = callback;
  }

  public setFriendStore(friendStore: FriendStore): void {
    this.friendStore = friendStore;
  }

  public updateFriends(friends: Friend[]): void {
    this.friends = friends;
    this.render();
  }

  public addFriend(friend: Friend): void {
    // Check if friend already exists
    const existingFriend = this.friends.find(f => f.id === friend.id);
    if (!existingFriend) {
      this.friends.unshift(friend);
      this.render();
    }
  }

  private render(): void {
    this.element.innerHTML = '';

    // Create scrollable container
    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'flex-1 overflow-y-auto p-2';

    // Friends Section
    const friendsSection = this.createFriendsSection();
    scrollContainer.appendChild(friendsSection);

    this.element.appendChild(scrollContainer);
  }


  private createFriendsSection(): HTMLElement {
    const section = document.createElement('div');

    // Header
    const header = document.createElement('div');
    header.className = 'flex items-center p-3 bg-secondary-50 border border-secondary-200 rounded-lg mb-2';
    header.innerHTML = `
      <div class="flex items-center gap-2">
        <span class="text-secondary-600">👥</span>
        <span class="font-medium text-secondary-800">Friends</span>
        <span class="text-xs bg-secondary-200 text-secondary-700 px-2 py-1 rounded-full">${this.friends.length}</span>
      </div>
    `;

    section.appendChild(header);

    // Friends List
    if (this.friends.length === 0) {
      const emptyState = document.createElement('div');
      emptyState.className = 'text-center py-8 text-secondary-500';
      emptyState.innerHTML = `
        <div class="text-center">
          <svg class="mx-auto h-12 w-12 text-secondary-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-2.239" />
          </svg>
          <p class="text-sm font-medium text-secondary-900">No friends yet</p>
          <p class="text-xs text-secondary-500 mt-1">Start adding friends to chat with them!</p>
        </div>
      `;
      section.appendChild(emptyState);
    } else {
      this.friends.forEach(friend => {
        const friendItem = this.createFriendItem(friend);
        section.appendChild(friendItem);
      });
    }

    return section;
  }

  private createFriendItem(friend: Friend): HTMLElement {
    const item = document.createElement('div');
    item.className = 'bg-white border border-secondary-200 rounded-lg p-3 mb-2 hover:bg-secondary-50 transition-colors';

    const onlineStatus = friend.isOnline
      ? '<span class="w-2 h-2 bg-green-500 rounded-full"></span>'
      : '<span class="w-2 h-2 bg-secondary-400 rounded-full"></span>';

    const lastSeenText = friend.isOnline
      ? 'Online'
      : friend.lastSeen
        ? `Last seen ${this.formatLastSeen(friend.lastSeen)}`
        : 'Offline';

    item.innerHTML = `
      <div class="flex items-center justify-between w-full">
        <div class="flex items-center gap-3 flex-1 min-w-0">
          <div class="relative flex-shrink-0">
            ${friend.avatar ? `
              <img src="${friend.avatar}" alt="Avatar" class="w-10 h-10 rounded-full object-cover border-2 border-white shadow-md" />
            ` : `
              <div class="player-avatar text-sm bg-primary-100 text-primary-600">
                ${(friend.displayName || friend.email).charAt(0).toUpperCase()}
              </div>
            `}
            <div class="absolute -bottom-1 -right-1 flex items-center justify-center w-4 h-4 bg-white rounded-full border border-secondary-200">
              ${onlineStatus}
            </div>
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-medium text-secondary-900 text-sm truncate">
              ${friend.displayName || friend.email}
            </div>
            <div class="text-xs text-secondary-500 truncate">
              ${lastSeenText}
            </div>
          </div>
        </div>
        <div class="flex gap-0 flex-shrink-0 pr-0 ml-auto">
          <button
            class="p-2 text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded transition-colors"
            title="Start Chat"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </button>
          <button
            class="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
            title="Remove Friend"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    `;

    // Add click handlers
    const buttons = item.querySelectorAll('button');
    buttons[0].onclick = (e) => {
      e.stopPropagation();
      this.handleStartChat(friend.id);
    };
    buttons[1].onclick = (e) => {
      e.stopPropagation();
      this.handleRemoveFriend(friend.id);
    };

    return item;
  }

  private formatLastSeen(lastSeen: Date | string): string {
    const now = new Date();
    const lastSeenDate = typeof lastSeen === 'string' ? new Date(lastSeen) : lastSeen;

    // Invalid date check
    if (isNaN(lastSeenDate.getTime())) {
      return 'unknown';
    }

    const diffInMinutes = Math.floor((now.getTime() - lastSeenDate.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  }


  private handleStartChat(friendId: number): void {
    console.log('Mock: Start chat with friend', friendId);
    if (this.onStartChat) {
      this.onStartChat(friendId);
    }
  }

  private async handleRemoveFriend(friendId: number): Promise<void> {
    if (confirm('Are you sure you want to remove this friend?')) {
      if (this.friendStore) {
        const success = await this.friendStore.removeFriend(friendId);
        if (success) {
          console.log('Friend removed successfully');
        } else {
          ErrorToast.show('Failed to remove friend. Please try again.');
        }
      } else {
        // Fallback: remove from local state only
        this.friends = this.friends.filter(f => f.id !== friendId);
        this.render();
      }
    }
  }


  public getElement(): HTMLElement {
    return this.element;
  }
}
