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
      const message =
        error instanceof Error ? error.message : 'Failed to update profile.';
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
      this.loadUserProfile();
    }, 0);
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
