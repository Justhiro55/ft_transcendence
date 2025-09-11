import { Store } from '@shared/store/Store.js';
import { api } from '@shared/utils/api.js';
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
  constructor() {
    super(initialUserState, 'user-store');
    this.validateToken();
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

  async loadUserProfile(): Promise<void> {
    this.setState({ isLoadingProfile: true, profileError: null });
    try {
      const profile = await api.getUserProfile();
      if (profile) {
        // UserをUserProfileに変換
        const userProfile: UserProfile = {
          email: profile.email,
          displayName: profile.displayName || null,
          avatar: (profile as any).avatar || null,
          isTwoFactorEnabled: profile.isTwoFactorEnabled || false,
        };
        this.setState({ profile: userProfile, isLoadingProfile: false });
      } else {
        this.setState({ profileError: 'Failed to load profile.', isLoadingProfile: false });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load profile.';
      this.setState({ profileError: message, isLoadingProfile: false });
    }
  }

  async updateUserProfile(data: Partial<UserProfile>): Promise<void> {
    this.setState({ isLoadingProfile: true, profileError: null });
    try {
      // UserProfileからAPIの期待する形式に変換
      const updateData = {
        email: data.email,
        displayName: data.displayName || undefined,
        avatar: data.avatar || undefined,
        isTwoFactorEnabled: data.isTwoFactorEnabled,
      };
      const updatedProfile = await api.updateUserProfile(updateData);
      if (updatedProfile) {
        // UserをUserProfileに変換
        const userProfile: UserProfile = {
          email: updatedProfile.email,
          displayName: updatedProfile.displayName || null,
          avatar: (updatedProfile as any).avatar || null,
          isTwoFactorEnabled: updatedProfile.isTwoFactorEnabled || false,
        };
        this.setState({ profile: userProfile, isLoadingProfile: false });
      } else {
        this.setState({ profileError: 'Failed to update profile.', isLoadingProfile: false });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile.';
      this.setState({ profileError: message, isLoadingProfile: false });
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
    setTimeout(() => this.validateToken(), 0);
  }

  logout(): void {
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
