import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { PlayerCard } from '../components/PlayerCard';
import { PlayerForm } from '../components/PlayerForm';
import { api } from '../utils/api';

export class PlayersPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private playerForm: PlayerForm;
  private playersContainer: HTMLElement;

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();
    this.playerForm = new PlayerForm(this.refreshPlayers.bind(this));

    this.playersContainer = document.createElement('div');
    this.playersContainer.className =
      'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6';
  }

  async refreshPlayers(): Promise<void> {
    this.playersContainer.innerHTML = '';
    const players = await api.getAllPlayers();

    if (players.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.className = 'text-gray-500 text-center col-span-full py-8';
      emptyMessage.textContent =
        'No players found. Create a new player using the form above.';
      this.playersContainer.appendChild(emptyMessage);
      return;
    }

    players.forEach(player => {
      const playerCard = new PlayerCard(player, this.refreshPlayers.bind(this));
      this.playersContainer.appendChild(playerCard.render());
    });
  }

  async render(): Promise<HTMLElement> {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow container mx-auto px-4 py-8';

    const pageTitle = document.createElement('h1');
    pageTitle.className = 'text-3xl font-bold mb-6';
    pageTitle.textContent = 'Players';

    const formContainer = document.createElement('div');
    formContainer.className = 'bg-white rounded-lg shadow-md p-6 mb-6';
    formContainer.appendChild(this.playerForm.render());

    const listContainer = document.createElement('div');
    listContainer.className = 'bg-white rounded-lg shadow-md p-6';

    const listTitle = document.createElement('h2');
    listTitle.className = 'text-xl font-semibold mb-4';
    listTitle.textContent = 'Player List';

    listContainer.appendChild(listTitle);
    listContainer.appendChild(this.playersContainer);

    main.appendChild(pageTitle);
    main.appendChild(formContainer);
    main.appendChild(listContainer);

    this.element.appendChild(main);

    this.element.appendChild(this.footer.render());

    await this.refreshPlayers();

    return this.element;
  }

  destroy(): void {}
}
