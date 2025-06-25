import { LoadingStore } from '../../store/LoadingStore.js';
import {
  GlobalLoaderText,
  GlobalLoaderClassnames
} from '../constants/GlobalLoader.constants.js';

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
    overlay.className = GlobalLoaderClassnames.overlay;

    const content = document.createElement('div');
    content.className = GlobalLoaderClassnames.content;

    const spinner = document.createElement('div');
    spinner.className = GlobalLoaderClassnames.spinner;

    const message = document.createElement('p');
    message.id = 'loading-message';
    message.className = GlobalLoaderClassnames.message;
    message.textContent = GlobalLoaderText.defaultMessage;

    content.appendChild(spinner);
    content.appendChild(message);
    overlay.appendChild(content);

    return overlay;
  }

  private subscribe(): void {
    this.unsubscribe = this.loadingStore.subscribe((state) => {
      const messageElement = this.element.querySelector('#loading-message') as HTMLElement;

      if (state.isLoading) {
        messageElement.textContent = state.message || GlobalLoaderText.defaultMessage;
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
