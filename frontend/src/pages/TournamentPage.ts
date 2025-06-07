import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { Tournament } from '../components/Tournament.js';
import { PongGame } from '../components/PongGame.js';



export class TournamentPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private tournament: Tournament;
  private gameArea: HTMLElement;
  private currentGame: PongGame | null = null;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'min-h-screen flex flex-col';
    this.header = new Header();
    this.footer = new Footer();
    this.gameArea = document.createElement('div');
    this.gameArea.className = 'h-96 bg-gray-200 border border-gray-300 rounded-lg';

    this.tournament = new Tournament();
  }



  render(): HTMLElement {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow container mx-auto px-4 py-8';

    const pageTitle = document.createElement('h1');
    pageTitle.className = 'text-3xl font-bold mb-6';
    pageTitle.textContent = 'Pong Tournament';

    main.appendChild(pageTitle);
    main.appendChild(this.tournament.render());
    main.appendChild(this.gameArea);

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    return this.element;
  }



  destroy(): void {
    if (this.currentGame) {
      this.currentGame.destroy();
    }
  }
}
