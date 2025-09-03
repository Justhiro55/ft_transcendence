import { Store } from '../../../shared/store/Store.js';
import { UserStore } from '../../user/store/UserStore.js';

export interface Friend {
  id: number;
  email: string;
  displayName?: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen?: Date;
}

export interface FriendRequest {
  id: number;
  requester: {
    id: number;
    email: string;
    displayName?: string;
    avatar?: string;
  };
  createdAt: Date;
}

export interface FriendState {
  friends: Friend[];
  friendRequests: FriendRequest[];
  sentRequests: FriendRequest[];
  isLoading: boolean;
  error: string | null;
}

export class FriendStore extends Store<FriendState> {
  private allUsers: Friend[] = [];
  
  constructor() {
    super({
      friends: [],
      friendRequests: [],
      sentRequests: [],
      isLoading: false,
      error: null
    });
  }

  public async loadFriends(): Promise<void> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const token = UserStore.getToken();
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/friends`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const result = await response.json();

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

  public async loadFriendRequests(): Promise<void> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const token = UserStore.getToken();
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/friends/requests`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const result = await response.json();

      if (result.success) {
        this.setState(state => ({
          ...state,
          friendRequests: result.requests || []
        }));
      } else {
        throw new Error(result.error || 'Failed to load friend requests');
      }

    } catch (error) {
      console.error('Error loading friend requests:', error);
      this.setState(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Failed to load friend requests'
      }));
    } finally {
      this.setState(state => ({ ...state, isLoading: false }));
    }
  }

  public async sendFriendRequest(receiverId: number): Promise<boolean> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const token = UserStore.getToken();
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/friends/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ receiverId })
      });

      const result = await response.json();

      if (result.success) {
        // Optionally reload friend requests to update UI
        await this.loadFriendRequests();
        return true;
      } else {
        throw new Error(result.error || 'Failed to send friend request');
      }

    } catch (error) {
      console.error('Error sending friend request:', error);
      this.setState(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Failed to send friend request'
      }));
      return false;
    } finally {
      this.setState(state => ({ ...state, isLoading: false }));
    }
  }

  public async acceptFriendRequest(requestId: number): Promise<boolean> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/friends/request/${requestId}/accept`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${UserStore.getToken()}`
        }
      });

      const result = await response.json();

      if (result.success) {
        // Remove from friend requests and reload friends
        this.setState(state => ({
          ...state,
          friendRequests: state.friendRequests.filter(req => req.id !== requestId)
        }));
        await this.loadFriends();
        return true;
      } else {
        throw new Error(result.error || 'Failed to accept friend request');
      }

    } catch (error) {
      console.error('Error accepting friend request:', error);
      this.setState(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Failed to accept friend request'
      }));
      return false;
    } finally {
      this.setState(state => ({ ...state, isLoading: false }));
    }
  }

  public async declineFriendRequest(requestId: number): Promise<boolean> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/friends/request/${requestId}/decline`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${UserStore.getToken()}`
        }
      });

      const result = await response.json();

      if (result.success) {
        // Remove from friend requests
        this.setState(state => ({
          ...state,
          friendRequests: state.friendRequests.filter(req => req.id !== requestId)
        }));
        return true;
      } else {
        throw new Error(result.error || 'Failed to decline friend request');
      }

    } catch (error) {
      console.error('Error declining friend request:', error);
      this.setState(state => ({
        ...state,
        error: error instanceof Error ? error.message : 'Failed to decline friend request'
      }));
      return false;
    } finally {
      this.setState(state => ({ ...state, isLoading: false }));
    }
  }

  public async removeFriend(friendId: number): Promise<boolean> {
    try {
      this.setState(state => ({ ...state, isLoading: true, error: null }));

      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/api/friends/${friendId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${UserStore.getToken()}`
        }
      });

      const result = await response.json();

      if (result.success) {
        // Remove from friends list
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
  public handleFriendRequest(friendRequest: FriendRequest): void {
    this.setState(state => ({
      ...state,
      friendRequests: [...state.friendRequests, friendRequest]
    }));
  }

  public handleFriendRequestAccepted(friendship: any): void {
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
}