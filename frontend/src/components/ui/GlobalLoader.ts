import { LoadingStore } from '../../store/LoadingStore.js';

export class GlobalLoader {
  private element: HTMLElement;
  private loadingStore: LoadingStore;
  private unsubscribe?: () => void;

  constructor() {
    this.loadingStore = LoadingStore.getInstance();
    this.element = this.createElement();
    this.subscribe();
  }

  private createElement(): HTMLElement {
    const overlay = document.createElement('div');
    overlay.id = 'global-loader';
    overlay.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] hidden';

    const content = document.createElement('div');
    content.className = 'bg-white rounded-lg p-8 max-w-sm mx-4 text-center shadow-xl';

    const spinner = document.createElement('div');
    spinner.className = 'inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent mb-4';

    const message = document.createElement('p');
    message.id = 'loading-message';
    message.className = 'text-gray-700 font-medium';
    message.textContent = 'Loading...';

    content.appendChild(spinner);
    content.appendChild(message);
    overlay.appendChild(content);

    return overlay;
  }

  private subscribe(): void {
    this.unsubscribe = this.loadingStore.subscribe((state) => {
      const messageElement = this.element.querySelector('#loading-message') as HTMLElement;

      if (state.isLoading) {
        messageElement.textContent = state.message || 'Loading...';
        this.element.classList.remove('hidden');
      } else {
        this.element.classList.add('hidden');
      }
    });
  }

  mount(): void {
    if (!document.getElementById('global-loader')) {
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
