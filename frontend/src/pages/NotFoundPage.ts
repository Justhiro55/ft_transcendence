export class NotFoundPage {
  constructor() {}

  public render(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'not-found-container';

    const content = document.createElement('div');
    content.className = 'not-found-content';

    const title = document.createElement('h1');
    title.textContent = '404';
    title.className = 'not-found-title';

    const message = document.createElement('p');
    message.textContent = 'The requested path could not be found';
    message.className = 'not-found-message';

    const button = document.createElement('button');
    button.textContent = 'Go Home';
    button.className = 'not-found-button';
    button.addEventListener('click', () => {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new CustomEvent('app:navigation'));
    });

    content.appendChild(title);
    content.appendChild(message);
    content.appendChild(button);
    container.appendChild(content);

    return container;
  }
}
