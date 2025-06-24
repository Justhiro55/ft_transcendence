import { Store } from './Store.js';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  duration?: number;
  autoClose?: boolean;
}

interface NotificationState {
  notifications: Notification[];
}

const initialState: NotificationState = {
  notifications: [],
};

export class NotificationStore extends Store<NotificationState> {
  private static instance: NotificationStore;

  private constructor() {
    super(initialState);
  }

  static getInstance(): NotificationStore {
    if (!NotificationStore.instance) {
      NotificationStore.instance = new NotificationStore();
    }
    return NotificationStore.instance;
  }

  addNotification(message: string, type: 'success' | 'error' | 'info' = 'success', duration = 3000): string {
    const id = `notification-${Date.now()}-${Math.random()}`;
    const newNotification: Notification = { id, message, type, duration };
    this.setState({ notifications: [...this.state.notifications, newNotification] });
    return id;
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

  removeNotification(id: string): void {
    this.setState({
      notifications: this.state.notifications.filter(n => n.id !== id),
    });
  }

  clearAll(): void {
    this.setState({ notifications: [] });
  }

  getNotifications(): Notification[] {
    return [...this.state.notifications];
  }
}
