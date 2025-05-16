export class Footer {
  private element: HTMLElement;

  constructor() {
    this.element = document.createElement('footer');
    this.element.className = 'bg-gray-800 text-white py-4 mt-auto';
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'container mx-auto px-4 text-center';

    const copyright = document.createElement('p');
    copyright.className = 'text-sm';
    copyright.textContent = `© ${new Date().getFullYear()} Pong Game. All rights reserved.`;

    container.appendChild(copyright);
    this.element.appendChild(container);

    return this.element;
  }
}
