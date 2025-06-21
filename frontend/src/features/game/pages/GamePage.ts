import { Header } from '@shared/components/Header.js';
import { Footer } from '@shared/components/Footer.js';
import { PongGame } from '../components/PongGame.js';
import { Section } from '@shared/components/Section.js';
import { Text } from '@shared/components/Text.js';

export class GamePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private pongGame: PongGame | null = null;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900';

    this.header = new Header();
    this.footer = new Footer();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = Section({
      className: 'grow container mx-auto px-4 py-8',
      children: [
        Text({ as: 'h1', className: 'text-3xl font-bold mb-6 text-white', children: 'Practice Mode' })
      ]
    });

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
