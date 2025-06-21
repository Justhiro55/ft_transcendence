import { Store } from '@shared/store/Store.js';

export interface UserState {
  isAuthenticated: boolean;
  user: {
    id?: string;
    email?: string;
    name?: string;
    avatarUrl?: string;
  } | null;
  token: string | null;
}

const initialUserState: UserState = {
  isAuthenticated: false,
  user: null,
  token: null
};

class UserStoreImpl {
  private store: Store<UserState>;

  constructor() {
    this.store = new Store<UserState>(initialUserState, 'user-store');

    this.validateToken();
  }

  private validateToken(): void {
    const { token } = this.store.getState();

    if (!token) {
      return;
    }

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
          const isValid = exp > currentTime;

          if (!isValid) {
            this.logout();
          }
        }
      }
    } catch {
      this.logout();
    }
  }

  login(token: string, user: UserState['user']): void {
    if (!token) {
      return;
    }

    this.store.setState({
      isAuthenticated: true,
      token,
      user
    });

    setTimeout(() => this.validateToken(), 0);
  }

  logout(): void {
    this.store.reset(initialUserState);
  }

  updateUserInfo(userInfo: Partial<UserState['user']>): void {
    const currentUser = this.store.getState().user;
    this.store.setState({
      user: currentUser ? { ...currentUser, ...userInfo } : userInfo
    });
  }

  subscribe(listener: (state: UserState) => void): () => void {
    return this.store.subscribe(listener);
  }

  getState(): UserState {
    return this.store.getState();
  }

  isAuthenticated(): boolean {
    return this.store.getState().isAuthenticated;
  }

  getToken(): string | null {
    return this.store.getState().token;
  }
}

export const UserStore = new UserStoreImpl();
