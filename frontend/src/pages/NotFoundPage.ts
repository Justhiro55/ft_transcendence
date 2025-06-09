export class NotFoundPage {
  constructor() {}

  public render(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'min-h-screen bg-gray-100 flex items-center justify-center px-4';

    const content = document.createElement('div');
    content.className = 'max-w-md w-full text-center';

    const title = document.createElement('h1');
    title.textContent = '404';
    title.className = 'text-9xl font-bold text-gray-300 mb-4';

    const message = document.createElement('p');
    message.textContent = 'Oops! The page you are looking for could not be found.';
    message.className = 'text-xl text-gray-600 mb-8';

    const button = document.createElement('button');
    button.textContent = '🏠 Go Home';
    button.className = 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200';
    button.addEventListener('click', () => {
      interface CustomWindow extends Window {
        router?: { navigate: (path: string) => void };
      }
      const customWindow = window as CustomWindow;
      if (customWindow.router) {
        customWindow.router.navigate('/');
      } else {
        window.location.href = '/';
      }
    });

    content.appendChild(title);
    content.appendChild(message);
    content.appendChild(button);
    container.appendChild(content);

    return container;
  }

  destroy(): void {}
}
