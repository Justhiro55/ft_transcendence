import { Store } from '@shared/store/Store.js';
import { api } from '@shared/utils/api.js';

export interface UserProfile {
  email: string;
  isTwoFactorEnabled: boolean;
}

export interface UserState {
  isAuthenticated: boolean;
  user: {
    id?: string;
    email?: string;
    name?: string;
    avatarUrl?: string;
  } | null;
  token: string | null;
  profile: UserProfile | null;
  isLoadingProfile: boolean;
  profileError: string | null;
}

const initialUserState: UserState = {
  isAuthenticated: false,
  user: null,
  token: null,
  profile: null,
  isLoadingProfile: false,
  profileError: null,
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
      const profile = (await api.getUserProfile()) as UserProfile;
      this.setState({ profile, isLoadingProfile: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load profile.';
      this.setState({ profileError: message, isLoadingProfile: false });
    }
  }

  async updateUserProfile(data: Partial<UserProfile>): Promise<void> {
    this.setState({ isLoadingProfile: true, profileError: null });
    try {
      const updatedProfile = (await api.updateUserProfile(data)) as UserProfile;
      this.setState({ profile: updatedProfile, isLoadingProfile: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile.';
      this.setState({ profileError: message, isLoadingProfile: false });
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
}

export const UserStore = new UserStoreImpl();
