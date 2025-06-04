export class Header {
  private element: HTMLElement;

  constructor() {
    this.element = document.createElement('header');
    this.element.className = 'bg-gray-800 text-white py-4';
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    const container = document.createElement('div');
    container.className =
      'container mx-auto px-4 flex justify-between items-center';

    const logo = document.createElement('a');
    logo.href = '/';
    logo.className = 'text-2xl font-bold';
    logo.textContent = 'Pong Game';

    const nav = document.createElement('nav');
    nav.className = 'flex gap-4';

    const links = [
      { text: 'Home', href: '/' },
      { text: 'Play', href: '/game' },
      { text: 'Players', href: '/players' },
    ];

    links.forEach(link => {
      const a = document.createElement('a');
      a.href = link.href;
      a.className = 'hover:text-blue-300 transition duration-200';
      a.textContent = link.text;
      nav.appendChild(a);
    });

    container.appendChild(logo);
    container.appendChild(nav);
    this.element.appendChild(container);

    return this.element;
  }
}
