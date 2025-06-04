import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

export class HomePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow container mx-auto px-4 py-8';

    const content = document.createElement('div');
    content.className = 'bg-white rounded-lg shadow-md p-6 mb-6';

    const title = document.createElement('h1');
    title.className = 'text-3xl font-bold mb-6 text-center';
    title.textContent = 'Welcome to Pong Game';

    const description = document.createElement('p');
    description.className = 'text-lg text-gray-700 mb-8 text-center';
    description.textContent =
      'Experience the classic arcade game with modern features!';

    const buttonsContainer = document.createElement('div');
    buttonsContainer.className = 'flex justify-center gap-4 flex-wrap';

    const playButton = document.createElement('a');
    playButton.href = '/game';
    playButton.className =
      'bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200';
    playButton.textContent = 'Play Now';

    const playersButton = document.createElement('a');
    playersButton.href = '/players';
    playersButton.className =
      'bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200';
    playersButton.textContent = 'View Players';

    buttonsContainer.appendChild(playButton);
    buttonsContainer.appendChild(playersButton);

    content.appendChild(title);
    content.appendChild(description);
    content.appendChild(buttonsContainer);
    main.appendChild(content);

    this.element.appendChild(main);

    this.element.appendChild(this.footer.render());

    return this.element;
  }

  destroy(): void {}
}
