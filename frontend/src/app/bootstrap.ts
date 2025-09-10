import { LoadingStore } from '@shared/store/LoadingStore.js';
import { GlobalLoader, ToastContainer, NavigationProgress } from '@shared/components/index.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { UserStore } from '../features/user/store/UserStore.js';
import { ChatStore } from '../features/chat/store/ChatStore.js';

export class Bootstrap {
  private globalLoader: GlobalLoader;
  private toastContainer: ToastContainer;
  private navigationProgress: NavigationProgress;
  private chatStore: ChatStore;

  constructor() {
    this.globalLoader = new GlobalLoader();
    this.toastContainer = new ToastContainer();
    this.navigationProgress = new NavigationProgress();
    this.chatStore = new ChatStore();
  }

  public init(): void {
    this.setupGlobalComponents();
    this.setupEnvironment();
    this.setupChatConnectionListener();
  }

  private setupGlobalComponents(): void {
    this.globalLoader.mount();
    this.toastContainer.mount();
    this.navigationProgress.mount();
  }

  private setupEnvironment(): void {
    if (import.meta.env.DEV) {
      // ... existing code ...
    }
  }

  public getLoadingStore(): LoadingStore {
    return LoadingStore.getInstance();
  }

  public getNotificationStore(): NotificationStore {
    return NotificationStore.getInstance();
  }

  private setupChatConnectionListener(): void {
    // Listen for authentication state changes
    UserStore.subscribe((state) => {
      if (state.isAuthenticated && state.user && state.user.id) {
        // User just logged in, establish WebSocket connection
        this.connectChatForUser(state.user.id);
      } else if (!state.isAuthenticated) {
        // User logged out, disconnect
        this.chatStore.disconnect();
      }
    });

    // Check if user is already authenticated at startup
    setTimeout(() => {
      const state = UserStore.getState();
      if (state.isAuthenticated && state.user && state.user.id) {
        this.connectChatForUser(state.user.id);
      }
    }, 500);
  }

  private async connectChatForUser(userId: number): Promise<void> {
    try {
      console.log('Bootstrap: Connecting chat for user:', userId);
      const chatState = this.chatStore.getState();
      if (!chatState.isConnected) {
        await this.chatStore.connect();
        console.log('Bootstrap: Chat connected successfully');
      }
    } catch (error) {
      console.error('Bootstrap: Failed to connect chat:', error);
    }
  }

  public getChatStore(): ChatStore {
    return this.chatStore;
  }
}

export default Bootstrap;
