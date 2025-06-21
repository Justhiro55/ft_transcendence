import { LoadingStore } from '@shared/store/LoadingStore.js';
import { GlobalLoader } from '@shared/components/GlobalLoader.js';
import { ToastContainer } from '@shared/components/ToastContainer.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { NavigationProgress } from '@shared/components/NavigationProgress.js';

export class Bootstrap {
  private globalLoader: GlobalLoader;
  private toastContainer: ToastContainer;
  private navigationProgress: NavigationProgress;

  constructor() {
    this.globalLoader = new GlobalLoader();
    this.toastContainer = new ToastContainer();
    this.navigationProgress = new NavigationProgress();
  }

  public init(): void {
    this.setupGlobalComponents();
    this.setupEnvironment();
  }

  private setupGlobalComponents(): void {
    this.globalLoader.mount();
    this.toastContainer.mount();
    this.navigationProgress.mount();
  }

  private setupEnvironment(): void {
    if (import.meta.env.DEV) {
      console.log('Development mode enabled');
      console.log('API URL:', import.meta.env.VITE_API_URL);
    }
  }

  public getLoadingStore(): LoadingStore {
    return LoadingStore.getInstance();
  }

  public getNotificationStore(): NotificationStore {
    return NotificationStore.getInstance();
  }
}

export default Bootstrap;
