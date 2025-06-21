import { Router } from '../router.js';

export class ErrorPage {
  private error?: Error;
  private router: Router;

  constructor(params?: Record<string, string>) {
    this.router = Router.getInstance();
    if (params?.error) {
      try {
        const parsed: unknown = JSON.parse(decodeURIComponent(params.error));
        if (this.isErrorLike(parsed)) {
          this.error = new Error(parsed.message);
        } else {
          this.error = new Error(String(parsed));
        }
      } catch {
        this.error = new Error(params.error);
      }
    }
  }

  private isErrorLike(value: unknown): value is { message: string } {
    return typeof value === 'object' &&
           value !== null &&
           'message' in value &&
           typeof (value as { message: unknown }).message === 'string';
  }

  render(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'min-h-screen bg-red-100 flex items-center justify-center px-4';

    const content = document.createElement('div');
    content.className = 'max-w-md w-full text-center';

    const title = document.createElement('h1');
    title.className = 'text-6xl font-bold text-red-500 mb-4';
    title.textContent = 'Error';

    const message = document.createElement('p');
    message.className = 'text-xl text-red-700 mb-8';
    message.textContent = this.error?.message || 'Something went wrong';

    const reloadButton = document.createElement('button');
    reloadButton.className = 'bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg transition-colors';
    reloadButton.textContent = 'Reload Page';
    reloadButton.onclick = () => window.location.reload();

    const homeButton = document.createElement('button');
    homeButton.className = 'ml-4 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors';
    homeButton.textContent = 'Go Home';
    homeButton.onclick = () => this.router.navigate('/');

    const backButton = document.createElement('button');
    backButton.className = 'ml-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors';
    backButton.textContent = 'Go Back';
    backButton.onclick = () => this.router.back();

    content.appendChild(title);
    content.appendChild(message);
    content.appendChild(reloadButton);
    content.appendChild(homeButton);
    content.appendChild(backButton);
    container.appendChild(content);

    return container;
  }
}
