import { Api } from '../utils/api.js';
import { Button } from './ui/Button';
import { Card } from './ui/Card';

interface Tournament {
  id: number;
  name: string;
  status: string;
  currentRound: number;
  winnerId?: number;
  createdAt: string;
  updatedAt: string;
}

export class TournamentList {
  private tournaments: Tournament[] = [];
  private api: Api;
  private clickHandler: ((event: Event) => void) | null = null;

  constructor() {
    this.api = new Api();
  }

  async loadTournaments(): Promise<void> {
    try {
      this.tournaments = await this.api.getAllTournaments();
    } catch {
      this.tournaments = [];
    }
  }

  render(): string {
    if (this.tournaments.length === 0) {
      return `
        <div class="text-center py-12">
          <p class="text-gray-200 text-lg mb-4">No tournaments found</p>
          ${Button({
            text: 'Create First Tournament',
            id: 'create-tournament-btn',
            className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors'
          }).outerHTML}
        </div>
      `;
    }

    return `
      <div class="space-y-4">
        <div class="flex justify-end items-center mb-4">
          ${Button({
            text: 'Create Tournament',
            id: 'create-tournament-btn',
            className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors'
          }).outerHTML}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${this.tournaments.map(tournament => this.renderTournamentCard(tournament)).join('')}
        </div>
      </div>
    `;
  }

  private renderTournamentCard(tournament: Tournament): string {
    const canDelete = true;
    const createdDate = tournament.createdAt ?
      (!isNaN(new Date(tournament.createdAt).getTime()) ?
        new Date(tournament.createdAt).toLocaleDateString() :
        null) :
      null;

    const hasValidRound = tournament.currentRound !== undefined && tournament.currentRound !== null;
    const hasPlayers = 'players' in tournament && Array.isArray(tournament.players) && tournament.players.length > 0;
    const hasValidCreatedDate = createdDate !== null;

    return Card({
      content: `
        <div class="flex justify-between items-start mb-4">
          <h3 class="text-xl font-semibold text-gray-800">${tournament.name}</h3>
          <span class="px-2 py-1 text-xs font-semibold rounded-full ${this.getStatusBadgeClass(tournament.status)}">
            ${tournament.status.toUpperCase()}
          </span>
        </div>

        <div class="text-sm text-gray-600 mb-4 space-y-1">
          ${hasValidRound ? `<p>Round: ${tournament.currentRound}</p>` : ''}
          ${hasPlayers ? `<p>Players: ${(tournament as Tournament & { players: unknown[] }).players.length}</p>` : ''}
          ${hasValidCreatedDate ? `<p>Created: ${createdDate}</p>` : ''}
        </div>

        <div class="flex gap-2">
          <button
            type="button"
            class="view-tournament-btn flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 rounded-md transition-colors"
            data-tournament-id="${tournament.id}"
          >
            View
          </button>

          <button
            type="button"
            class="delete-tournament-btn ${canDelete ?
              'bg-red-600 hover:bg-red-700 text-white' :
              'bg-gray-400 text-white cursor-not-allowed'
            } font-bold py-2 px-3 rounded-md ${canDelete ? 'transition-colors' : ''}"
            data-tournament-id="${tournament.id}"
            ${!canDelete ? 'disabled title="Cannot delete active or completed tournaments"' : ''}
          >
            🗑️
          </button>
        </div>
      `
    }).outerHTML;
  }

  private getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'registration':
        return 'bg-yellow-100 text-yellow-800';
      case 'ongoing':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  setupEventListeners(): void {
    const container = document.querySelector('#app');
    if (!container) return;

    if (this.clickHandler) {
      container.removeEventListener('click', this.clickHandler);
      this.clickHandler = null;
    }

    this.clickHandler = (event: Event) => {
      const target = event.target as HTMLElement;

      if (target.matches('#create-tournament-btn')) {
        event.preventDefault();
        event.stopPropagation();
        void this.handleCreateTournament();
      } else if (target.matches('.view-tournament-btn')) {
        event.preventDefault();
        event.stopPropagation();
        const tournamentId = target.getAttribute('data-tournament-id');
        if (tournamentId) {
          this.handleViewTournament(parseInt(tournamentId));
        }
      } else if (target.matches('.delete-tournament-btn') && !target.hasAttribute('disabled')) {
        event.preventDefault();
        event.stopPropagation();
        const tournamentId = target.getAttribute('data-tournament-id');
        if (tournamentId) {
          void this.handleDeleteTournament(parseInt(tournamentId));
        }
      }
    };

    container.addEventListener('click', this.clickHandler);
  }

  private async handleCreateTournament(): Promise<void> {
    const name = prompt('Enter tournament name:');
    if (!name?.trim()) return;

    try {
      const tournament = await this.api.createTournament(name.trim());

      if (tournament) {
        await this.loadTournaments();
        this.rerenderList();
      } else {
        alert('Failed to create tournament');
      }
    } catch {
      alert('Error creating tournament');
    }
  }

  private handleViewTournament(tournamentId: number): void {
    interface CustomWindow extends Window {
      router?: { navigate: (path: string) => void };
    }
    (window as CustomWindow).router?.navigate(`/tournament/${tournamentId}`);
  }

  private async handleDeleteTournament(tournamentId: number): Promise<void> {
    const tournament = this.tournaments.find(t => t.id === tournamentId);
    if (!tournament) return;

    if (!confirm(`Are you sure you want to delete "${tournament.name}"?`)) {
      return;
    }

    try {
      const success = await this.api.deleteTournament(tournamentId);

      if (success) {
        await this.loadTournaments();
        this.rerenderList();
      } else {
        alert('Failed to delete tournament');
      }
    } catch {
      alert('Error deleting tournament');
    }
  }

  private rerenderList(): void {
    const container = document.querySelector('#tournament-list-container');
    if (container) {
      container.innerHTML = this.render();
    }
  }

  destroy(): void {
    if (this.clickHandler) {
      const container = document.querySelector('#app');
      if (container) {
        container.removeEventListener('click', this.clickHandler);
      }
      this.clickHandler = null;
    }
  }
}
