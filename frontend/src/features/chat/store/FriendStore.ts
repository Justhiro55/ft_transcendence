import { Store } from '../../../shared/store/Store.js';
import { UserStore } from '../../user/store/UserStore.js';
import { api } from '../../../shared/utils/api.js';

export interface Friend {
  id: number;
  email: string;
  displayName?: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen?: Date;
}

export interface FriendState {
  friends: Friend[];
  isLoading: boolean;
  error: string | null;
}

export class FriendStore extends Store<FriendState> {
  private allUsers: Friend[] = [];
  
  constructor() {
    super({
      friends: [],
      isLoading: false,
      error: null
    });
  }

  public async loadFriends(): Promise<void> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const result = await api.getFriends();

      if (result.success) {
        this.setState(state => ({
          ...state,
          friends: result.friends || []
        }));
      } else {
        throw new Error(result.error || 'Failed to load friends');
      }

    } catch (error) {
      console.error('Error loading friends:', error);
      this.setState(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Failed to load friends'
      }));
    } finally {
      this.setState(state => ({ ...state, isLoading: false }));
    }
  }

  // Immediate friend add (no request/accept flow needed)
  public async addFriend(friendId: number): Promise<boolean> {
    try {
      console.log(`[FriendStore] addFriend called for friendId: ${friendId}`);
      
      // Check if already friend before making API call
      const isAlreadyFriend = this.isFriend(friendId);
      if (isAlreadyFriend) {
        console.log(`[FriendStore] User ${friendId} is already a friend, skipping API call`);
        return true; // Return true since they're already friends
      }
      
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const result = await api.addFriend(friendId);

      if (result.success) {
        // Reload friends list to update UI
        await this.loadFriends();
        return true;
      } else {
        throw new Error(result.error || 'Failed to add friend');
      }

    } catch (error) {
      console.error('Error adding friend:', error);
      this.setState(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Failed to add friend'
      }));
      return false;
    } finally {
      this.setState(state => ({ ...state, isLoading: false }));
    }
  }

  public async removeFriend(friendId: number): Promise<boolean> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const result = await api.removeFriend(friendId);

      if (result.success) {
        // Remove from friends list immediately for better UX
        this.setState(state => ({
          ...state,
          friends: state.friends.filter(friend => friend.id !== friendId)
        }));
        return true;
      } else {
        throw new Error(result.error || 'Failed to remove friend');
      }

    } catch (error) {
      console.error('Error removing friend:', error);
      this.setState(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Failed to remove friend'
      }));
      return false;
    } finally {
      this.setState(state => ({ ...state, isLoading: false }));
    }
  }

  public async loadAllUsers(): Promise<void> {
    try {
      const token = UserStore.getToken();
      if (!token) {
        console.warn('No auth token available for loading users');
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/users?limit=100`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to load users: ${response.status}`);
      }

      this.allUsers = await response.json();
    } catch (error) {
      console.error('Error loading all users:', error);
    }
  }

  public async searchUsers(query: string): Promise<any[]> {
    try {
      // If no users loaded yet, load them first
      if (this.allUsers.length === 0) {
        await this.loadAllUsers();
      }

      if (query.length < 2) {
        return this.allUsers.slice(0, 10); // Return first 10 users if no query
      }

      // Filter from cached users
      const filteredUsers = this.allUsers.filter(user => {
        const searchText = query.toLowerCase();
        return (
          user.displayName?.toLowerCase().includes(searchText) ||
          user.email.toLowerCase().includes(searchText)
        );
      });

      return filteredUsers.slice(0, 20); // Limit to 20 results

    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  }

  // WebSocket event handlers
  public handleFriendAdded(friendship: any): void {
    // Reload friends list to get updated friend
    this.loadFriends();
  }

  public handleFriendRemoved(data: { userId: number }): void {
    this.setState(state => ({
      ...state,
      friends: state.friends.filter(friend => friend.id !== data.userId)
    }));
  }

  public updateFriendOnlineStatus(userId: number, isOnline: boolean): void {
    this.setState(state => ({
      ...state,
      friends: state.friends.map(friend => 
        friend.id === userId 
          ? { ...friend, isOnline, lastSeen: isOnline ? undefined : new Date() }
          : friend
      )
    }));
  }

  public isFriend(userId: number): boolean {
    const state = this.getState();
    const friends = state.friends;
    const isFriendResult = friends.some(friend => friend.id === userId);
    
    console.log(`[FriendStore] isFriend check for userId ${userId}:`);
    console.log(`[FriendStore] Current friends count: ${friends.length}`);
    console.log(`[FriendStore] Friend IDs: [${friends.map(f => f.id).join(', ')}]`);
    console.log(`[FriendStore] Is friend result: ${isFriendResult}`);
    
    return isFriendResult;
  }

  public getFriendIds(): number[] {
    const state = this.getState();
    return state.friends.map(friend => friend.id);
  }
}