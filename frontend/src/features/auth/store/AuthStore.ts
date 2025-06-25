import { Store } from '@shared/store/Store.js';
import { api } from '@shared/utils/api.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import {
  LoginPageText
} from '../constants/LoginPage.constants.js';
import { RegisterPageText } from '../constants/RegisterPage.constants.js';

export interface AuthState {
  isLoading: boolean;
  error: string | null;
  success: string | null;
}

const initialState: AuthState = {
  isLoading: false,
  error: null,
  success: null,
};

class AuthStore extends Store<AuthState> {
  private api: typeof api;
  private notificationStore: NotificationStore;

  constructor() {
    super(initialState);
    this.api = api;
    this.notificationStore = NotificationStore.getInstance();
  }

  async login(email: string, password: string): Promise<void> {
    this.setState({ isLoading: true, error: null, success: null });

    try {
      const loginResult = await this.api.login(email, password);
      if (loginResult) {
        this.setState({ isLoading: false, success: LoginPageText.successMessage });
        this.notificationStore.success(LoginPageText.successMessage);
      } else {
        const error = LoginPageText.loginFailedError;
        this.setState({ isLoading: false, error });
        this.notificationStore.error(error);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : LoginPageText.networkError;
      console.error('Login error:', error);
      this.setState({ isLoading: false, error: errorMessage });
      this.notificationStore.error(errorMessage);
    }
  }

  async register(email: string, password: string): Promise<void> {
    this.setState({ isLoading: true, error: null, success: null });
    try {
      await this.api.register(email, password);
      this.setState({ isLoading: false, success: RegisterPageText.successMessage });
      this.notificationStore.success(RegisterPageText.successMessage);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : RegisterPageText.registrationFailed;
      console.error('Registration error:', error);
      this.setState({ isLoading: false, error: errorMessage });
      this.notificationStore.error(errorMessage);
    }
  }

  resetState(): void {
    this.setState(initialState);
  }
}

export const authStore = new AuthStore();
