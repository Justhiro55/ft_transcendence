import { Store } from '@shared/store/Store.js';
import { api, ApiError } from '@shared/utils/api.js';
import type { UserProfile, UserState } from '../types/index.js';

const initialUserState: UserState = {
  isAuthenticated: false,
  user: null,
  token: null,
  profile: null,
  isLoadingProfile: false,
  profileError: null,
  otherUserProfile: null,
  isLoadingOtherProfile: false,
  otherProfileError: null,
};

class UserStoreImpl extends Store<UserState> {
  private heartbeatInterval: number | null = null;
  private readonly HEARTBEAT_INTERVAL = 60000; // 60 seconds (1 minute)

  constructor() {
    super(initialUserState, 'user-store');
    this.validateToken();
    this.setupOnlineStatusHandlers();
  }

  private validateToken(): void {
    const { token } = this.getState();
    if (!token) return;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        this.logout();
        return;
      }
      const payload: unknown = JSON.parse(atob(parts[1]));
      if (typeof payload === 'object' && payload && 'exp' in payload) {
        const exp = payload.exp;
        if (typeof exp === 'number') {
          const currentTime = Math.floor(Date.now() / 1000);
          if (exp <= currentTime) {
            this.logout();
          }
        }
      }
    } catch {
      this.logout();
    }
  }

  private setupOnlineStatusHandlers(): void {
    // Set user online when page becomes visible
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.isAuthenticated()) {
        this.setOnline();
      }
    });

    // Set user offline when page is about to unload
    window.addEventListener('beforeunload', () => {
      if (this.isAuthenticated()) {
        // Use synchronous fetch for reliable offline status update
        try {
          const token = this.getToken();
          if (token) {
            fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/auth/api/users/me/online-status`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ isOnline: false }),
              keepalive: true
            }).catch(() => {
              // Ignore errors during page unload
            });
          }
        } catch (error) {
          // Ignore errors during page unload
        }
      }
    });

    // Handle page focus/blur
    window.addEventListener('focus', () => {
      if (this.isAuthenticated()) {
        this.setOnline();
      }
    });

    // Remove blur event listener as it's too aggressive
    // Users should remain online when switching tabs
  }

  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = window.setInterval(async () => {
      if (this.isAuthenticated()) {
        try {
          console.log('[UserStore] Sending heartbeat...');
          await api.sendHeartbeat();
          console.log('[UserStore] Heartbeat sent successfully');
        } catch (error) {
          console.error('[UserStore] Heartbeat failed:', error);
        }
      }
    }, this.HEARTBEAT_INTERVAL);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  async setOnline(): Promise<void> {
    if (!this.isAuthenticated()) return;

    try {
      console.log('[UserStore] Setting user online...');
      await api.updateOnlineStatus(true);
      this.startHeartbeat();
      console.log('[UserStore] User set online successfully');
    } catch (error) {
      console.error('[UserStore] Failed to set online status:', error);
    }
  }

  async setOffline(): Promise<void> {
    if (!this.isAuthenticated()) return;

    try {
      console.log('[UserStore] Setting user offline...');
      await api.updateOnlineStatus(false);
      this.stopHeartbeat();
      console.log('[UserStore] User set offline successfully');
    } catch (error) {
      console.error('[UserStore] Failed to set offline status:', error);
    }
  }

  async getOnlineUsers(): Promise<any[]> {
    if (!this.isAuthenticated()) {
      console.log('[UserStore] Not authenticated, returning empty online users list');
      return [];
    }

    try {
      console.log('[UserStore] Fetching online users...');
      const result = await api.getOnlineUsers();
      console.log('[UserStore] Online users API response:', result);
      const users = result.success ? result.users || [] : [];
      console.log('[UserStore] Returning online users:', users.length, 'users');
      return users;
    } catch (error) {
      console.error('[UserStore] Failed to get online users:', error);
      return [];
    }
  }

  async loadUserProfile(): Promise<void> {
    this.setState({ isLoadingProfile: true, profileError: null });
    try {
      const user = await api.getUserProfile();
      if (!user) {
        this.setState({ profile: null, isLoadingProfile: false });
        return;
      }
      const profile: UserProfile = {
        email: user.email,
        isTwoFactorEnabled: !!user.isTwoFactorEnabled,
        avatar: (user as any).avatar ?? null,
        displayName: user.displayName ?? null,
        secret: user.secret,
      };
      this.setState({ profile, isLoadingProfile: false });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load profile.';
      this.setState({ profileError: message, isLoadingProfile: false });
    }
  }

  async updateUserProfile(
    data: Partial<UserProfile>
  ): Promise<UserProfile | null> {
    this.setState({ isLoadingProfile: true, profileError: null });
    try {
      const updatedUser = await api.updateUserProfile(data as any);
      if (!updatedUser) {
        this.setState({ profileError: 'Failed to update profile.', isLoadingProfile: false });
        return null;
      }
      const updatedProfile: UserProfile = {
        email: updatedUser.email,
        isTwoFactorEnabled: !!updatedUser.isTwoFactorEnabled,
        avatar: (updatedUser as any).avatar ?? null,
        displayName: updatedUser.displayName ?? null,
        secret: updatedUser.secret,
      };
      this.setState({ profile: updatedProfile, isLoadingProfile: false });
      return updatedProfile;
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 413) {
          this.setState({ profileError: 'PAYLOAD_TOO_LARGE', isLoadingProfile: false });
          return null;
        }
        this.setState({ profileError: error.message || 'Failed to update profile.', isLoadingProfile: false });
        return null;
      }
      const message = error instanceof Error ? error.message : 'Failed to update profile.';
      this.setState({ profileError: message, isLoadingProfile: false });
      return null;
    }
  }

  async loadOtherUserProfile(userId: string): Promise<void> {
    this.setState({ isLoadingOtherProfile: true, otherProfileError: null });
    try {
      const profile = await api.getUserProfileById(userId);
      if (profile) {
        // UserWithProfileをUserProfileに変換
        const userProfile: UserProfile = {
          email: profile.email,
          displayName: profile.displayName || null,
          avatar: profile.avatar || null,
          isTwoFactorEnabled: profile.isTwoFactorEnabled || false,
        };
        this.setState({ otherUserProfile: userProfile, isLoadingOtherProfile: false });
      } else {
        this.setState({ otherProfileError: 'Failed to load user profile.', isLoadingOtherProfile: false });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load user profile.';
      this.setState({ otherProfileError: message, isLoadingOtherProfile: false });
    }
  }

  login(token: string, user: UserState['user']): void {
    if (!token) return;
    this.setState({
      isAuthenticated: true,
      token,
      user,
    });
    setTimeout(() => {
      this.validateToken();
      this.setOnline(); // Set user online after login
      this.loadUserProfile();
    }, 0);
  }

  logout(): void {
    this.setOffline(); // Set user offline before logout
    this.stopHeartbeat();
    this.reset(initialUserState);
  }

  updateUserInfo(userInfo: Partial<UserState['user']>): void {
    const currentUser = this.getState().user;
    this.setState({
      user: currentUser ? { ...currentUser, ...userInfo } : userInfo,
    });
  }

  isAuthenticated(): boolean {
    return this.getState().isAuthenticated;
  }

  getToken(): string | null {
    return this.getState().token;
  }

  getCurrentUser(): UserState['user'] {
    return this.getState().user;
  }
}

export const UserStore = new UserStoreImpl();
