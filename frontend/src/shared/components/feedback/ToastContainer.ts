import { NotificationStore } from '../../store/NotificationStore.js';
import {
  ToastContainerClassnames,
  ToastContainerText,
  ToastContainerConfig
} from '../constants/ToastContainer.constants.js';

interface Notification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
  autoClose?: boolean;
}

export class ToastContainer {
  private element: HTMLElement;
  private notificationStore: NotificationStore;
  private unsubscribe?: () => void;
  private autoHideTimers: Map<string, NodeJS.Timeout> = new Map();

  constructor() {
    this.notificationStore = NotificationStore.getInstance();
    this.element = this.createElement();
    this.subscribe();
  }

  private createElement(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = ToastContainerClassnames.container;
    return container;
  }

  private createToastElement(notification: Notification): HTMLElement {
    const toast = document.createElement('div');
    toast.id = `toast-${notification.id}`;

    toast.className = `${ToastContainerClassnames.toast.base} ${ToastContainerClassnames.toast[notification.type]}`;

    const icon = document.createElement('span');
    icon.className = ToastContainerClassnames.icon;
    icon.textContent = ToastContainerText.icons[notification.type];

    const message = document.createElement('span');
    message.className = ToastContainerClassnames.message;
    message.textContent = notification.message;

    const closeButton = document.createElement('button');
    closeButton.className = ToastContainerClassnames.closeButton;
    closeButton.innerHTML = ToastContainerText.closeButton;
    closeButton.onclick = () => {
      this.removeToast(notification.id);
    };

    toast.appendChild(icon);
    toast.appendChild(message);
    toast.appendChild(closeButton);

    setTimeout(() => {
      toast.classList.remove(...ToastContainerClassnames.toast.hidden.split(' '));
      toast.classList.add(...ToastContainerClassnames.toast.visible.split(' '));
    }, ToastContainerConfig.animationDelay);

    // Auto-hide timer
    const duration = notification.duration || ToastContainerConfig.autoHideDuration;
    if (notification.autoClose !== false) {
      const timer = setTimeout(() => {
        this.removeToast(notification.id);
      }, duration);
      this.autoHideTimers.set(notification.id, timer);
    }

    return toast;
  }

  private subscribe(): void {
    this.unsubscribe = this.notificationStore.subscribe((state) => {
      const notifications = state.notifications;
      const existingToasts = Array.from(this.element.children);
      const existingIds = existingToasts.map(toast => toast.id.replace('toast-', ''));

      notifications.forEach(notification => {
        if (!existingIds.includes(notification.id)) {
          const toastElement = this.createToastElement(notification);
          this.element.appendChild(toastElement);
        }
      });

      existingToasts.forEach(toast => {
        const id = toast.id.replace('toast-', '');
        if (!notifications.some(n => n.id === id)) {
          this.removeToastElement(toast as HTMLElement);
        }
      });
    });
  }

  private removeToast(id: string): void {
    // Clear the auto-hide timer if it exists
    const timer = this.autoHideTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.autoHideTimers.delete(id);
    }
    this.notificationStore.removeNotification(id);
  }

  private removeToastElement(toastElement: HTMLElement): void {
    const id = toastElement.id.replace('toast-', '');
    // Clear the auto-hide timer if it exists
    const timer = this.autoHideTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.autoHideTimers.delete(id);
    }

    toastElement.classList.add(...ToastContainerClassnames.toast.hidden.split(' '));
    setTimeout(() => {
      if (toastElement.parentNode) {
        toastElement.parentNode.removeChild(toastElement);
      }
    }, ToastContainerConfig.removeDelay);
  }

  mount(): void {
    if (!document.getElementById('toast-container')) {
      document.body.appendChild(this.element);
    }
  }

  destroy(): void {
    // Clear all auto-hide timers
    this.autoHideTimers.forEach(timer => clearTimeout(timer));
    this.autoHideTimers.clear();

    if (this.unsubscribe) {
      this.unsubscribe();
    }
    if (this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
