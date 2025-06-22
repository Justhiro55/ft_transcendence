import { Header, Footer, Section, Text, Container } from '@shared/components/index.js';
import { PongGame } from '../components/PongGame.js';
import { GamePageClassnames, GamePageConfig, GamePageText } from '../constants/index.js';

export class GamePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private pongGame: PongGame | null = null;

  constructor() {
    this.header = new Header();
    this.footer = new Footer();
    this.element = Container({
      className: GamePageClassnames.pageContainer,
      children: [this.header.render(), this.createMainContent(), this.footer.render()]
    });
  }

  private createMainContent(): HTMLElement {
    const main = Section({
      className: GamePageClassnames.mainSection,
      children: [Text({ as: 'h1', className: GamePageClassnames.title, children: GamePageText.title })]
    });

    this.pongGame = new PongGame(GamePageConfig);

    const gameContainer = this.pongGame.render();
    main.appendChild(gameContainer);
    this.pongGame.startGame();

    return main;
  }

  render(): HTMLElement {
    return this.element;
  }

  destroy(): void {
    if (this.pongGame) {
      this.pongGame.destroy();
    }
  }
}
