import { Api } from '../utils/api.js';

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
      console.log('TournamentList: Loading tournaments...');
      this.tournaments = await this.api.getAllTournaments();
      console.log('TournamentList: Loaded tournaments:', this.tournaments);
    } catch (error) {
      console.error('TournamentList: Error loading tournaments:', error);
      this.tournaments = [];
    }
  }

  render(): string {
    console.log('TournamentList: Rendering with tournaments:', this.tournaments);

    if (this.tournaments.length === 0) {
      return `
        <div class="text-center py-12">
          <p class="text-gray-500 text-lg mb-4">No tournaments found</p>
          <button id="create-tournament-btn" class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
            Create First Tournament
          </button>
        </div>
      `;
    }

    return `
      <div class="space-y-4">
        <div class="flex justify-between items-center">
          <h2 class="text-2xl font-bold text-gray-800">All Tournaments</h2>
          <button id="create-tournament-btn" class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
            Create Tournament
          </button>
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
    const hasPlayers = (tournament as any).players && (tournament as any).players.length > 0;
    const hasValidCreatedDate = createdDate !== null;

    return `
      <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <div class="flex justify-between items-start mb-4">
          <h3 class="text-xl font-semibold text-gray-800">${tournament.name}</h3>
          <span class="px-2 py-1 text-xs font-semibold rounded-full ${this.getStatusBadgeClass(tournament.status)}">
            ${tournament.status.toUpperCase()}
          </span>
        </div>

        <div class="text-sm text-gray-600 mb-4 space-y-1">
          ${hasValidRound ? `<p>Round: ${tournament.currentRound}</p>` : ''}
          ${hasPlayers ? `<p>Players: ${(tournament as any).players.length}</p>` : ''}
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
      </div>
    `;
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
      console.log('TournamentList: Previous event listener removed');
    }

    this.clickHandler = (event: Event) => {
      const target = event.target as HTMLElement;
      console.log('TournamentList: Event target:', target, 'Classes:', target.classList.toString());

      if (target.matches('#create-tournament-btn')) {
        event.preventDefault();
        event.stopPropagation();
        this.handleCreateTournament();
      } else if (target.matches('.view-tournament-btn')) {
        event.preventDefault();
        event.stopPropagation();
        const tournamentId = target.getAttribute('data-tournament-id');
        if (tournamentId) {
          console.log('TournamentList: View tournament clicked:', tournamentId);
          this.handleViewTournament(parseInt(tournamentId));
        }
      } else if (target.matches('.delete-tournament-btn') && !target.hasAttribute('disabled')) {
        event.preventDefault();
        event.stopPropagation();
        const tournamentId = target.getAttribute('data-tournament-id');
        if (tournamentId) {
          console.log('TournamentList: Delete tournament clicked:', tournamentId);
          this.handleDeleteTournament(parseInt(tournamentId));
        }
      }
    };

    container.addEventListener('click', this.clickHandler);
    console.log('TournamentList: Event listeners setup completed');
  }

  private async handleCreateTournament(): Promise<void> {
    const name = prompt('Enter tournament name:');
    if (!name?.trim()) return;

    try {
      console.log('TournamentList: Creating tournament with name:', name);
      const tournament = await this.api.createTournament(name.trim());

      if (tournament) {
        console.log('TournamentList: Tournament created successfully:', tournament);
        await this.loadTournaments();
        this.rerenderList();
      } else {
        console.error('TournamentList: Failed to create tournament');
        alert('Failed to create tournament');
      }
    } catch (error) {
      console.error('TournamentList: Error creating tournament:', error);
      alert('Error creating tournament');
    }
  }

  private handleViewTournament(tournamentId: number): void {
    console.log('TournamentList: Navigating to tournament detail:', tournamentId);
    (window as any).router.navigate(`/tournament/${tournamentId}`);
  }

  private async handleDeleteTournament(tournamentId: number): Promise<void> {
    const tournament = this.tournaments.find(t => t.id === tournamentId);
    if (!tournament) return;

    if (!confirm(`Are you sure you want to delete "${tournament.name}"?`)) {
      return;
    }

    try {
      console.log('TournamentList: Deleting tournament:', tournamentId);
      const success = await this.api.deleteTournament(tournamentId);

      if (success) {
        console.log('TournamentList: Tournament deleted successfully');
        await this.loadTournaments();
        this.rerenderList();
      } else {
        console.error('TournamentList: Failed to delete tournament');
        alert('Failed to delete tournament');
      }
    } catch (error) {
      console.error('TournamentList: Error deleting tournament:', error);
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
        console.log('TournamentList: Event listener removed on destroy');
      }
      this.clickHandler = null;
    }
  }
}
