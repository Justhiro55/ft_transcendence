import { Store } from './Store.js';
import { StoreDebugger } from './StoreDebugger.js';

// User state interface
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

// Initial state
const initialUserState: UserState = {
  isAuthenticated: false,
  user: null,
  token: null
};

// User store class
class UserStoreImpl {
  private store: Store<UserState>;
  private debugger: StoreDebugger<UserState>;

  constructor() {
    // Store state in local storage with key 'user-store'
    this.store = new Store<UserState>(initialUserState, 'user-store');
    this.debugger = new StoreDebugger<UserState>(this.store, 'UserStore');

    // 디버거 비활성화 (로그 제거)
    // if (import.meta.env.DEV) {
    //   this.debugger.enable();
    // }

    // Validate token on initialization
    this.validateToken();
  }

  // Validate token
  private validateToken(): void {
    const { token } = this.store.getState();

    if (!token) {
      return;
    }

    try {
      // Split the token and check format
      const parts = token.split('.');
      if (parts.length !== 3) {
        this.logout();
        return;
      }

      // Parse the payload
      const payload = JSON.parse(atob(parts[1]));

      // 디버그 로그 제거
      // if (import.meta.env.DEV) {
      //   console.log('Token payload:', payload);
      // }

      // Check if expiration exists
      if (!payload.exp) {
        // We continue as it might be a token without expiration
        return;
      }

      // Check if token is expired
      const currentTime = Math.floor(Date.now() / 1000);
      const isValid = payload.exp > currentTime;

      // 디버그 로그 제거
      // if (import.meta.env.DEV) {
      //   console.log(`Token expiration: ${new Date(payload.exp * 1000).toISOString()}`);
      //   console.log(`Current time: ${new Date(currentTime * 1000).toISOString()}`);
      //   console.log(`Token valid: ${isValid}`);
      // }

      if (!isValid) {
        // Log out if token is expired
        this.logout();
      }
    } catch (error) {
      // Log out if token format is invalid
      this.logout();
    }
  }

  // Login
  login(token: string, user: UserState['user']): void {
    if (!token) {
      return;
    }

    this.store.setState({
      isAuthenticated: true,
      token,
      user
    });

    // Validate the token immediately after setting
    setTimeout(() => this.validateToken(), 0);

    // 디버그 로그 제거
    // if (import.meta.env.DEV) {
    //   console.log('Login successful, token stored');
    // }
  }

  // Logout
  logout(): void {
    this.store.reset(initialUserState);
    // 디버그 로그 제거
    // if (import.meta.env.DEV) {
    //   console.log('Logged out, user state reset');
    // }
  }

  // Update user info
  updateUserInfo(userInfo: Partial<UserState['user']>): void {
    const currentUser = this.store.getState().user;
    this.store.setState({
      user: currentUser ? { ...currentUser, ...userInfo } : userInfo
    });
  }

  // Subscribe to state changes
  subscribe(listener: (state: UserState) => void): () => void {
    return this.store.subscribe(listener);
  }

  // Get current state
  getState(): UserState {
    return this.store.getState();
  }

  // Check if authenticated
  isAuthenticated(): boolean {
    return this.store.getState().isAuthenticated;
  }

  // Get token
  getToken(): string | null {
    return this.store.getState().token;
  }

  // Print debug info
  debug(): void {
    // 디버그 로그 최소화
    // this.debugger.printDebugInfo();
    // const state = this.store.getState();
    // console.log('Authentication status:', state.isAuthenticated);
    // console.log('User:', state.user);
    // if (state.token) {
    //   console.log('Token present:', !!state.token);
    //   this.validateToken();
    // } else {
    //   console.log('No token present');
    // }
  }
}

// Singleton instance
export const UserStore = new UserStoreImpl();
