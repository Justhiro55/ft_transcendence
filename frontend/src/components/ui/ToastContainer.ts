import { NotificationStore } from '../../store/NotificationStore.js';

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

  constructor() {
    this.notificationStore = NotificationStore.getInstance();
    this.element = this.createElement();
    this.subscribe();
  }

  private createElement(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed top-4 right-4 z-[9998] space-y-2 max-w-sm';
    return container;
  }

  private createToastElement(notification: Notification): HTMLElement {
    const toast = document.createElement('div');
    toast.id = `toast-${notification.id}`;

    const baseClasses = 'flex items-center p-4 rounded-lg shadow-lg text-white font-medium transform transition-all duration-300 ease-in-out translate-x-full opacity-0';

    const typeClasses = {
      success: 'bg-green-600',
      error: 'bg-red-600',
      warning: 'bg-yellow-600',
      info: 'bg-blue-600'
    };

    toast.className = `${baseClasses} ${typeClasses[notification.type]}`;

    const icon = document.createElement('span');
    icon.className = 'mr-3 text-lg';
    icon.textContent = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️'
    }[notification.type];

    const message = document.createElement('span');
    message.className = 'flex-1';
    message.textContent = notification.message;

    const closeButton = document.createElement('button');
    closeButton.className = 'ml-3 text-white hover:text-gray-200 transition-colors';
    closeButton.innerHTML = '✕';
    closeButton.onclick = () => {
      this.removeToast(notification.id);
    };

    toast.appendChild(icon);
    toast.appendChild(message);
    toast.appendChild(closeButton);

    setTimeout(() => {
      toast.classList.remove('translate-x-full', 'opacity-0');
      toast.classList.add('translate-x-0', 'opacity-100');
    }, 10);

    return toast;
  }

  private subscribe(): void {
    this.unsubscribe = this.notificationStore.subscribe((notifications) => {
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
    this.notificationStore.removeNotification(id);
  }

  private removeToastElement(toastElement: HTMLElement): void {
    toastElement.classList.add('translate-x-full', 'opacity-0');
    setTimeout(() => {
      if (toastElement.parentNode) {
        toastElement.parentNode.removeChild(toastElement);
      }
    }, 300);
  }

  mount(): void {
    if (!document.getElementById('toast-container')) {
      document.body.appendChild(this.element);
    }
  }

  destroy(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    if (this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
