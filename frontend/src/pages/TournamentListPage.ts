import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { TournamentList } from '../components/TournamentList.js';

export class TournamentListPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private tournamentList: TournamentList;
  private isInitialized: boolean = false;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();
    this.tournamentList = new TournamentList();
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow container mx-auto px-4 py-8';

    const listContainer = document.createElement('div');
    listContainer.id = 'tournament-list-container';
    listContainer.innerHTML = this.tournamentList.render();

    main.appendChild(listContainer);

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    if (!this.isInitialized) {
      this.tournamentList.setupEventListeners();
      this.isInitialized = true;
    }

    return this.element;
  }

  async initialize(): Promise<HTMLElement> {
    await this.tournamentList.loadTournaments();
    return this.render();
  }

  destroy(): void {
    this.tournamentList.destroy();
    this.isInitialized = false;
  }
}
