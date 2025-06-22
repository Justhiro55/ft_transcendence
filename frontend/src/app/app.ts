import { Router } from './router.js';
import { GlobalLoader, ToastContainer } from '@shared/components/index.js';
import { ErrorStore } from '@shared/store/ErrorStore.js';
import { ErrorPage } from './pages/ErrorPage.js';

export class App {
  private router: Router;

  constructor() {
    this.router = Router.getInstance();
  }

  init(): void {
    try {
      const appElement = document.getElementById('app');
      if (!appElement) {
        throw new Error('App element not found');
      }

      const globalLoader = new GlobalLoader();
      globalLoader.mount();

      const toastContainer = new ToastContainer();
      toastContainer.mount();

      ErrorStore.getInstance();

      interface CustomWindow extends Window {
        router?: unknown;
      }
      (window as CustomWindow).router = this.router;
    } catch (error) {
      this.renderError(error instanceof Error ? error : new Error('Unknown error'));
    }
  }

  private renderError(error: Error): void {
    const appElement = document.getElementById('app');
    if (appElement) {
      const errorPage = new ErrorPage();
      errorPage.setError(error);
      appElement.innerHTML = '';
      appElement.appendChild(errorPage.render());
    }
  }
}
