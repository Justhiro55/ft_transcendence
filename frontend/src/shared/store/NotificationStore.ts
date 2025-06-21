type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  duration?: number;
  autoClose?: boolean;
}

type NotificationSubscriber = (notifications: Notification[]) => void;

export class NotificationStore {
  private static instance: NotificationStore;
  private notifications: Notification[] = [];
  private subscribers: NotificationSubscriber[] = [];

  static getInstance(): NotificationStore {
    if (!NotificationStore.instance) {
      NotificationStore.instance = new NotificationStore();
    }
    return NotificationStore.instance;
  }

  addNotification(
    message: string,
    type: NotificationType = 'info',
    duration: number = 5000,
    autoClose: boolean = true
  ): string {
    const id = `notification-${Date.now()}-${Math.random()}`;
    const notification: Notification = {
      id,
      type,
      message,
      duration,
      autoClose
    };

    this.notifications.push(notification);
    this.notifySubscribers();

    if (autoClose && duration > 0) {
      setTimeout(() => {
        this.removeNotification(id);
      }, duration);
    }

    return id;
  }

  removeNotification(id: string): void {
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.notifySubscribers();
  }

  clearAll(): void {
    this.notifications = [];
    this.notifySubscribers();
  }

  getNotifications(): Notification[] {
    return [...this.notifications];
  }

  subscribe(callback: NotificationSubscriber): () => void {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(sub => sub !== callback);
    };
  }

  private notifySubscribers(): void {
    this.subscribers.forEach(callback => callback([...this.notifications]));
  }

  success(message: string, duration?: number): string {
    return this.addNotification(message, 'success', duration);
  }

  error(message: string, duration?: number): string {
    return this.addNotification(message, 'error', duration);
  }

  info(message: string, duration?: number): string {
    return this.addNotification(message, 'info', duration);
  }

  warning(message: string, duration?: number): string {
    return this.addNotification(message, 'warning', duration);
  }
}
