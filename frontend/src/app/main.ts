import '../shared/styles/index.css';
import { Router } from './router.js';
import { GlobalLoader } from '@shared/components/GlobalLoader.js';
import { ToastContainer } from '@shared/components/ToastContainer.js';
import { ErrorStore } from '@shared/store/ErrorStore.js';

function initializeApp(): void {
  try {
    const appElement = document.getElementById('app');
    if (!appElement) {
      throw new Error('App element not found');
    }

    const globalLoader = new GlobalLoader();
    globalLoader.mount();

    const toastContainer = new ToastContainer();
    toastContainer.mount();

    const errorStore = ErrorStore.getInstance();

    const router = Router.getInstance();
    interface CustomWindow extends Window {
      router?: unknown;
    }
    (window as CustomWindow).router = router;
  } catch (error) {
    console.error('Failed to initialize app:', error);

    const appElement = document.getElementById('app');
    if (appElement) {
      appElement.innerHTML = `
        <div class="min-h-screen bg-red-900 flex items-center justify-center text-white">
          <div class="text-center">
            <h1 class="text-4xl font-bold mb-4">🚨 Application Error</h1>
            <p class="text-xl mb-4">Failed to initialize the application</p>
            <button onclick="window.location.reload()" class="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-medium">
              🔄 Reload Page
            </button>
          </div>
        </div>
      `;
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void initializeApp();
  });
} else {
  initializeApp();
}
