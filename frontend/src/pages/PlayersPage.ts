import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { Api } from '../utils/api';

interface Player {
  id: number;
  alias: string;
}

export class PlayersPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private api: Api;
  private players: Player[] = [];

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();
    this.api = new Api();
  }

  async loadPlayers(): Promise<void> {
    try {
      console.log('PlayersPage: Loading user players...');

      const token = localStorage.getItem('token');

      if (token) {
        this.players = await this.api.getUserPlayers() as any;
        console.log('PlayersPage: Loaded user players:', this.players);
      } else {
        this.players = await this.api.getAllPlayers() as any;
        console.log('PlayersPage: Loaded all players:', this.players);
      }
    } catch (error) {
      console.error('PlayersPage: Error loading players:', error);
      this.players = [];
    }
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow';
    main.innerHTML = this.renderContent();

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    this.setupEventListeners();

    return this.element;
  }

  private renderContent(): string {
    const token = localStorage.getItem('token');
    const isAuthenticated = !!token;

    return `
      <div class="container mx-auto px-4 py-8">
        <div class="max-w-4xl mx-auto">
          <h1 class="text-3xl font-bold text-gray-800 mb-8">${isAuthenticated ? 'My Players' : 'All Players'}</h1>

          ${isAuthenticated ? `
          <div class="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 class="text-xl font-semibold text-gray-800 mb-4">Create New Player</h2>
            <div class="flex gap-4">
              <input
                type="text"
                id="player-alias-input"
                placeholder="Enter player alias"
                class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                id="create-player-btn"
                class="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
              >
                Create Player
              </button>
            </div>
          </div>
          ` : `
          <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
            <h2 class="text-xl font-semibold text-yellow-800 mb-2">Want to manage your own players?</h2>
            <p class="text-yellow-700 mb-4">Log in to create and manage your personal player profiles.</p>
            <a href="/auth/login" class="bg-yellow-600 hover:bg-yellow-700 text-white px-6 py-2 rounded-lg font-medium transition-colors inline-block">
              Log In
            </a>
          </div>
          `}

          <div class="bg-white rounded-lg shadow-md p-6">
            <h2 class="text-xl font-semibold text-gray-800 mb-6">Player List</h2>
            <div id="players-container">
              ${this.renderPlayersList()}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderPlayersList(): string {
    console.log('PlayersPage: Rendering players list, count:', this.players.length);

    if (!this.players || this.players.length === 0) {
      return `
        <div class="text-center py-8">
          <p class="text-gray-500 text-lg">No players found</p>
          <p class="text-gray-400 text-sm mt-2">Create your first player using the form above</p>
        </div>
      `;
    }

    const validPlayers = this.players.filter(player =>
      player && typeof player === 'object' && player.alias && player.id
    );

    console.log('PlayersPage: Valid players count:', validPlayers.length);

    if (validPlayers.length === 0) {
      return `
        <div class="text-center py-8">
          <p class="text-gray-500 text-lg">No valid players found</p>
          <p class="text-gray-400 text-sm mt-2">Create your first player using the form above</p>
        </div>
      `;
    }

    return `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${validPlayers.map(player => this.renderPlayerCard(player)).join('')}
      </div>
    `;
  }

  private renderPlayerCard(player: Player): string {
    const alias = player?.alias || 'Unknown';
    const playerId = player?.id || 0;
    const token = localStorage.getItem('token');
    const isAuthenticated = !!token;

    return `
      <div class="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-3">
            <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <span class="text-blue-600 font-bold">${alias.charAt(0).toUpperCase()}</span>
            </div>
            <div>
              <h3 class="font-semibold text-gray-800">${alias}</h3>
              <p class="text-sm text-gray-500">ID: ${playerId}</p>
            </div>
          </div>
          ${isAuthenticated ? `
          <div class="flex gap-2">
            <button
              class="edit-player-btn text-blue-600 hover:text-blue-800 p-1"
              data-player-id="${playerId}"
              title="Edit Player"
            >
              ✏️
            </button>
            <button
              class="delete-player-btn text-red-600 hover:text-red-800 p-1"
              data-player-id="${playerId}"
              title="Delete Player"
            >
              🗑️
            </button>
          </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  setupEventListeners(): void {
    const container = document.querySelector('#app');
    if (!container) return;

    container.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;

      if (target.matches('#create-player-btn')) {
        event.preventDefault();
        this.handleCreatePlayer();
      } else if (target.matches('.edit-player-btn')) {
        event.preventDefault();
        const playerId = target.getAttribute('data-player-id');
        if (playerId) {
          this.handleEditPlayer(parseInt(playerId));
        }
      } else if (target.matches('.delete-player-btn')) {
        event.preventDefault();
        const playerId = target.getAttribute('data-player-id');
        if (playerId) {
          this.handleDeletePlayer(parseInt(playerId));
        }
      }
    });

    const aliasInput = document.querySelector('#player-alias-input') as HTMLInputElement;
    if (aliasInput) {
      aliasInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
          this.handleCreatePlayer();
        }
      });
    }
  }

  private async handleCreatePlayer(): Promise<void> {
    const aliasInput = document.querySelector('#player-alias-input') as HTMLInputElement;
    if (!aliasInput) return;

    const alias = aliasInput.value.trim();
    if (!alias) {
      alert('Please enter a player alias');
      return;
    }

    try {
      console.log('PlayersPage: Creating player with alias:', alias);
      const player = await this.api.createPlayer(alias);

      if (player) {
        console.log('PlayersPage: Player created successfully:', player);
        aliasInput.value = '';

        this.players.push({
          id: player.id,
          alias: player.alias
        });

        this.rerenderPlayersList();
      } else {
        console.error('PlayersPage: Failed to create player');
        alert('Failed to create player');
      }
    } catch (error) {
      console.error('PlayersPage: Error creating player:', error);
      alert('Error creating player');
    }
  }

  private handleEditPlayer(playerId: number): void {
    const player = this.players.find(p => p.id === playerId);
    if (!player) return;

    const newAlias = prompt('Enter new alias:', player.alias);
    if (!newAlias?.trim() || newAlias.trim() === player.alias) return;

    this.updatePlayer(playerId, newAlias.trim());
  }

  private async updatePlayer(playerId: number, alias: string): Promise<void> {
    try {
      console.log('PlayersPage: Updating player:', playerId, 'with alias:', alias);
      const player = await this.api.updatePlayer(playerId, { alias });

      if (player) {
        console.log('PlayersPage: Player updated successfully:', player);

        const playerIndex = this.players.findIndex(p => p.id === playerId);
        if (playerIndex !== -1) {
          this.players[playerIndex] = {
            id: player.id,
            alias: player.alias
          };
        }

        this.rerenderPlayersList();
      } else {
        console.error('PlayersPage: Failed to update player');
        alert('Failed to update player');
      }
    } catch (error) {
      console.error('PlayersPage: Error updating player:', error);
      alert('Error updating player');
    }
  }

  private async handleDeletePlayer(playerId: number): Promise<void> {
    const player = this.players.find(p => p.id === playerId);
    if (!player) return;

    if (!confirm(`Are you sure you want to delete player "${player.alias}"?`)) {
      return;
    }

    try {
      console.log('PlayersPage: Deleting player:', playerId);
      const success = await this.api.deletePlayer(playerId);

      if (success) {
        console.log('PlayersPage: Player deleted successfully');

        this.players = this.players.filter(p => p.id !== playerId);

        this.rerenderPlayersList();
      } else {
        console.error('PlayersPage: Failed to delete player');
        alert('Failed to delete player');
      }
    } catch (error) {
      console.error('PlayersPage: Error deleting player:', error);
      alert('Error deleting player');
    }
  }

  private rerenderPlayersList(): void {
    const container = document.querySelector('#players-container');
    if (container) {
      container.innerHTML = this.renderPlayersList();
    }
  }

  async initialize(): Promise<HTMLElement> {
    await this.loadPlayers();
    return this.render();
  }

  destroy(): void {}
}
