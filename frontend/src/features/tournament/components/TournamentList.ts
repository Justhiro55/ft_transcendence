import { api } from '@shared/utils/api.js';
import { Card, Button, Text, Container } from '@shared/components/index.js';
import {
  TournamentListText,
  TournamentListClassnames,
  TournamentStatusBadgeClasses,
  TournamentListConfig
} from '../constants/index.js';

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
  private api: typeof api;
  private clickHandler: ((event: Event) => void) | null = null;
  private onDeleteTournament?: (tournamentId: number, tournamentName: string) => void;
  private containerElement?: HTMLElement;

  constructor() {
    this.api = api;
  }

  setDeleteHandler(handler: (tournamentId: number, tournamentName: string) => void): void {
    this.onDeleteTournament = handler;
  }

  setContainer(container: HTMLElement): void {
    this.containerElement = container;
  }

  async loadTournaments(): Promise<void> {
    try {
      this.tournaments = await this.api.getAllTournaments();
    } catch {
      this.tournaments = [];
    }
  }

  render(): HTMLElement {
    if (this.tournaments.length === 0) {
      const message = Text({
        as: 'p',
        className: TournamentListClassnames.emptyMessage,
        children: TournamentListText.noTournamentsMessage
      });

      return Container({
        className: TournamentListClassnames.emptyState,
        children: [message]
      });
    }

    const tournamentCards = this.tournaments.map(tournament => this.renderTournamentCard(tournament));

    const grid = Container({
      className: TournamentListClassnames.grid,
      children: tournamentCards
    });

    return Container({
      className: TournamentListClassnames.container,
      children: [grid]
    });
  }

  private renderTournamentCard(tournament: Tournament): HTMLElement {
    const canDelete = true;
    const createdDate = this.formatDate(tournament.createdAt);

    const hasValidRound = tournament.currentRound !== undefined && tournament.currentRound !== null;
    const hasPlayers = 'players' in tournament && Array.isArray(tournament.players) && tournament.players.length > 0;
    const hasValidCreatedDate = createdDate !== null;

    const title = Text({
      as: 'h3',
      className: TournamentListClassnames.title,
      children: tournament.name
    });

    const statusBadge = Text({
      as: 'span',
      className: `${TournamentListClassnames.statusBadge} ${this.getStatusBadgeClass(tournament.status)}`,
      children: tournament.status.toUpperCase()
    });

    const header = Container({
      className: TournamentListClassnames.header,
      children: [title, statusBadge]
    });

    const detailsChildren: HTMLElement[] = [];

    if (hasValidRound) {
      const roundInfo = Text({
        as: 'p',
        children: `${TournamentListText.round} ${tournament.currentRound}`
      });
      detailsChildren.push(roundInfo);
    }

    if (hasPlayers) {
      const playersInfo = Text({
        as: 'p',
        children: `${TournamentListText.players} ${(tournament as Tournament & { players: unknown[] }).players.length}`
      });
      detailsChildren.push(playersInfo);
    }

    if (hasValidCreatedDate) {
      const createdInfo = Text({
        as: 'p',
        children: `${TournamentListText.created} ${createdDate}`
      });
      detailsChildren.push(createdInfo);
    }

    const details = Container({
      className: TournamentListClassnames.details,
      children: detailsChildren
    });

    const viewButton = Button({
      text: TournamentListText.view,
      className: TournamentListClassnames.viewButton,
      type: 'button'
    });
    viewButton.setAttribute(TournamentListConfig.attributes.tournamentId, tournament.id.toString());

    const deleteButton = Button({
      text: TournamentListText.delete,
      className: canDelete ? TournamentListClassnames.deleteButton : TournamentListClassnames.deleteButtonDisabled,
      type: 'button'
    });
    deleteButton.setAttribute(TournamentListConfig.attributes.tournamentId, tournament.id.toString());

    if (!canDelete) {
      deleteButton.disabled = true;
      deleteButton.title = TournamentListText.deleteTooltip;
    }

    const actions = Container({
      className: TournamentListClassnames.actions,
      children: [viewButton, deleteButton]
    });

    const cardContent = Container({
      children: [header, details, actions]
    });

    return Card({
      content: cardContent.innerHTML
    });
  }

  private getStatusBadgeClass(status: string): string {
    return TournamentStatusBadgeClasses[status as keyof typeof TournamentStatusBadgeClasses] || TournamentStatusBadgeClasses.default;
  }

  private formatDate(dateString: string): string | null {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return null;
    }
    return date.toLocaleDateString();
  }

  setupEventListeners(): void {
    const container = this.containerElement;
    if (!container) return;

    if (this.clickHandler) {
      container.removeEventListener('click', this.clickHandler);
      this.clickHandler = null;
    }

    this.clickHandler = (event: Event) => {
      const target = event.target as HTMLElement;

      if (target.matches(TournamentListConfig.selectors.viewButton)) {
        event.preventDefault();
        event.stopPropagation();
        const tournamentId = target.getAttribute(TournamentListConfig.attributes.tournamentId);
        if (tournamentId) {
          this.handleViewTournament(parseInt(tournamentId));
        }
      } else if (target.matches(TournamentListConfig.selectors.deleteButton) && !target.hasAttribute(TournamentListConfig.attributes.disabled)) {
        event.preventDefault();
        event.stopPropagation();
        const tournamentId = target.getAttribute(TournamentListConfig.attributes.tournamentId);
        if (tournamentId) {
          this.handleDeleteTournament(parseInt(tournamentId));
        }
      }
    };

    container.addEventListener('click', this.clickHandler);
  }

  private handleViewTournament(tournamentId: number): void {
    interface CustomWindow extends Window {
      router?: { navigate: (path: string) => void };
    }
    (window as CustomWindow).router?.navigate(`/tournament/${tournamentId}`);
  }

  private handleDeleteTournament(tournamentId: number): void {
    const tournament = this.tournaments.find(t => t.id === tournamentId);
    if (!tournament) return;

    if (this.onDeleteTournament) {
      this.onDeleteTournament(tournamentId, tournament.name);
    }
  }

  destroy(): void {
    if (this.clickHandler && this.containerElement) {
      this.containerElement.removeEventListener('click', this.clickHandler);
      this.clickHandler = null;
    }
  }
}
