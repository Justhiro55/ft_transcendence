type LoadingState = {
  isLoading: boolean;
  message?: string;
};

type LoadingSubscriber = (state: LoadingState) => void;

export class LoadingStore {
  private static instance: LoadingStore;
  private state: LoadingState = { isLoading: false };
  private subscribers: LoadingSubscriber[] = [];

  static getInstance(): LoadingStore {
    if (!LoadingStore.instance) {
      LoadingStore.instance = new LoadingStore();
    }
    return LoadingStore.instance;
  }

  getState(): LoadingState {
    return { ...this.state };
  }

  setLoading(isLoading: boolean, message?: string): void {
    this.state = { isLoading, message };
    this.notifySubscribers();
  }

  subscribe(callback: LoadingSubscriber): () => void {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(sub => sub !== callback);
    };
  }

  private notifySubscribers(): void {
    this.subscribers.forEach(callback => callback(this.getState()));
  }
}
