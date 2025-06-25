import { Card, Button, Text, Container } from '@shared/components/index.js';
import { Badge } from '@shared/components/atoms/Badge.js';
import {
  TournamentListText,
  TournamentListClassnames,
  TournamentListConfig,
  TournamentListTextType,
  TournamentListClassnamesType,
  TournamentListConfigType
} from '../constants/TournamentListPage.constants.js';
import { getTournamentStatusText, getTournamentStatusColor } from '@shared/utils/tournamentStatus.js';
import type { TournamentInfo } from '../types/index.js';

export class TournamentList {
  public tournaments: TournamentInfo[] = [];
  private clickHandler: ((event: Event) => void) | null = null;
  private onDeleteTournament?: (tournamentId: number, tournamentName: string) => void;
  private containerElement?: HTMLElement;

  private readonly text: TournamentListTextType = TournamentListText;
  private readonly classnames: TournamentListClassnamesType = TournamentListClassnames;
  private readonly config: TournamentListConfigType = TournamentListConfig;

  setDeleteHandler(handler: (tournamentId: number, tournamentName: string) => void): void {
    this.onDeleteTournament = handler;
  }

  setContainer(container: HTMLElement): void {
    this.containerElement = container;
  }

  render(): HTMLElement {
    if (this.tournaments.length === 0) {
      const message = Text({
        as: 'p',
        className: this.classnames.emptyMessage,
        children: this.text.noTournamentsMessage
      });

      return Container({
        className: this.classnames.emptyState,
        children: [message]
      });
    }

    const tournamentCards = this.tournaments.map(tournament => this.renderTournamentCard(tournament));

    const grid = Container({
      className: this.classnames.grid,
      children: tournamentCards
    });

    return Container({
      className: this.classnames.container,
      children: [grid]
    });
  }

  private renderTournamentCard(tournament: TournamentInfo): HTMLElement {
    const canDelete = true;
    const createdDate = this.formatDate(tournament.createdAt);

    const hasValidRound = tournament.currentRound !== undefined && tournament.currentRound !== null;
    const hasPlayers = Array.isArray(tournament.players) && tournament.players.length > 0;
    const hasValidCreatedDate = createdDate !== null;

    const title = Text({
      as: 'h3',
      className: this.classnames.title,
      children: tournament.name
    });

    const statusBadge = Badge({
      text: getTournamentStatusText(tournament.status),
      color: getTournamentStatusColor(tournament.status)
    });

    const header = Container({
      className: this.classnames.header,
      children: [title, statusBadge]
    });

    const detailsChildren = [] as HTMLElement[];

    if (hasValidRound) {
      const roundInfo = Text({
        as: 'p',
        children: `${this.text.round} ${tournament.currentRound}`
      });
      detailsChildren.push(roundInfo);
    }

    if (hasPlayers) {
      const playersInfo = Text({
        as: 'p',
        children: `${this.text.players} ${tournament.players!.length}`
      });
      detailsChildren.push(playersInfo);
    }

    if (hasValidCreatedDate) {
      const createdInfo = Text({
        as: 'p',
        children: `${this.text.created} ${createdDate}`
      });
      detailsChildren.push(createdInfo);
    }

    const details = Container({
      className: this.classnames.details,
      children: detailsChildren
    });

    const viewButton = Button({
      text: this.text.view,
      className: this.classnames.viewButton,
      type: 'button'
    });
    viewButton.setAttribute(this.config.dataTournamentId, tournament.id.toString());

    const deleteButton = Button({
      text: this.text.delete,
      className: canDelete ? this.classnames.deleteButton : this.classnames.deleteButtonDisabled,
      type: 'button'
    });
    deleteButton.setAttribute(this.config.dataTournamentId, tournament.id.toString());

    if (!canDelete) {
      deleteButton.disabled = true;
      deleteButton.title = this.text.deleteTooltip;
    }

    const actions = Container({
      className: this.classnames.actions,
      children: [viewButton, deleteButton]
    });

    const cardContent = Container({
      children: [header, details, actions]
    });

    return Card({
      content: cardContent.innerHTML
    });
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

      if (target.matches(this.config.viewBtnSelector)) {
        event.preventDefault();
        event.stopPropagation();
        const tournamentId = target.getAttribute(this.config.dataTournamentId);
        if (tournamentId) {
          this.handleViewTournament(parseInt(tournamentId));
        }
      } else if (target.matches(this.config.deleteBtnSelector) && target.hasAttribute(this.config.dataTournamentId)) {
        event.preventDefault();
        event.stopPropagation();
        const tournamentId = target.getAttribute(this.config.dataTournamentId);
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
