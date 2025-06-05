import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { PongGame } from '../components/PongGame.js';

export class GamePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private pongGame: PongGame | null = null;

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

    const pageTitle = document.createElement('h1');
    pageTitle.className = 'text-3xl font-bold mb-6';
    pageTitle.textContent = 'Practice Mode';

    main.appendChild(pageTitle);

    this.pongGame = new PongGame({
      player1Name: 'Player 1',
      player2Name: 'Player 2',
      player1Color: 'white',
      player2Color: 'white',
      winningScore: 99,
      showControls: true,
      showResetButton: true
    });

    const gameContainer = this.pongGame.render();
    main.appendChild(gameContainer);

    this.pongGame.startGame();

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    return this.element;
  }

  destroy(): void {
    if (this.pongGame) {
      this.pongGame.destroy();
    }
  }
}
