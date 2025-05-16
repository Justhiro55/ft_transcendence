export class ErrorComponent {
  private element: HTMLElement;

  constructor(message: string, onRetry?: () => void) {
    this.element = document.createElement('div');
    this.element.style.color = 'red';
    this.element.style.padding = '20px';

    const title = document.createElement('h2');
    title.textContent = 'Error';
    title.style.marginBottom = '8px';
    this.element.appendChild(title);

    const msg = document.createElement('p');
    msg.textContent = message;
    msg.style.marginBottom = '12px';
    this.element.appendChild(msg);

    if (onRetry) {
      const retryBtn = document.createElement('button');
      retryBtn.textContent = 'Retry';
      retryBtn.style.padding = '8px 16px';
      retryBtn.style.background = '#0066cc';
      retryBtn.style.color = 'white';
      retryBtn.style.border = 'none';
      retryBtn.style.borderRadius = '4px';
      retryBtn.style.marginTop = '10px';
      retryBtn.onclick = onRetry;
      this.element.appendChild(retryBtn);
    }
  }

  render(): HTMLElement {
    return this.element;
  }
}
