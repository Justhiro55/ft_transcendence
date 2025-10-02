import { Text, Card, Button, Section, ErrorMessage } from '@shared/components/index.js';
import { Badge } from '@shared/components/atoms/Badge.js';
import {
  TournamentMatchesClassnames,
  TournamentMatchesText,
  getStatusColor,
  getMatchStatusText,
} from '../constants/index.js';
import type { TournamentInfo, TournamentMatch, AnnouncementData } from '../types/index.js';
import { UserStore } from '@features/user/store/UserStore.js';

export class TournamentMatches {
  private tournament: TournamentInfo;
  private announcement: AnnouncementData | null;
  private allMatches: TournamentMatch[];
  private onStartGame: (match: TournamentMatch, button: HTMLButtonElement) => Promise<void>;
  private onJoinGame: (gameId: string, match: TournamentMatch) => void;

  constructor(
    tournament: TournamentInfo,
    announcement: AnnouncementData | null,
    allMatches: TournamentMatch[],
    handlers: {
      onStartGame: (match: TournamentMatch, button: HTMLButtonElement) => Promise<void>;
      onJoinGame: (gameId: string, match: TournamentMatch) => void;
    }
  ) {
    this.tournament = tournament;
    this.announcement = announcement;
    this.allMatches = allMatches;
    this.onStartGame = handlers.onStartGame;
    this.onJoinGame = handlers.onJoinGame;
  }

  updateData(
    tournament: TournamentInfo,
    announcement: AnnouncementData | null,
    allMatches: TournamentMatch[]
  ): void {
    this.tournament = tournament;
    this.announcement = announcement;
    this.allMatches = allMatches;
  }

  renderMatchesSection(): HTMLElement {
    const matchesSection = Section({
      className: TournamentMatchesClassnames.matchesSection,
      children: []
    });

    const title = Text({ as: 'h2', className: TournamentMatchesClassnames.matchesTitle, children: TournamentMatchesText.title });
    matchesSection.appendChild(title);

    if (!Array.isArray(this.allMatches) || this.allMatches.length === 0) {
      const emptyMessage = Text({
        as: 'p',
        className: TournamentMatchesClassnames.emptyMessage,
        children: this.getEmptyMatchesMessage()
      });
      matchesSection.appendChild(emptyMessage);
      return matchesSection;
    }

    const scrollContainer = Section({
      className: TournamentMatchesClassnames.scrollContainer,
      children: [...this.allMatches]
        .sort((a, b) => a.round - b.round)
        .map(match =>
          Card({
            className: TournamentMatchesClassnames.readOnlyCard,
            content: this.createReadOnlyMatchCard(match)
          })
        )
    });
    matchesSection.appendChild(scrollContainer);
    return matchesSection;
  }

  renderCurrentMatchSection(): HTMLElement {
    const currentMatchSection = Section({
      className: TournamentMatchesClassnames.currentMatchSection,
      children: []
    });

    if (!this.tournament) return currentMatchSection;

    if (this.tournament.status === 'completed') {
      if (this.tournament.winnerId) {
        const winner = this.tournament.players?.find(p => p.id === this.tournament.winnerId);
        const winnerName = winner ? winner.alias : `Player #${this.tournament.winnerId}`;
        const winnerCard = Card({
          className: TournamentMatchesClassnames.winnerCard,
          content: Text({ as: 'h3', className: TournamentMatchesClassnames.winnerText, children: TournamentMatchesText.winnerAnnouncement(winnerName) })
        });
        currentMatchSection.appendChild(winnerCard);
      }
      return currentMatchSection;
    }

    if (!this.announcement) {
      const noMatchMessage = ErrorMessage({ message: TournamentMatchesText.noMatchesAvailable });
      currentMatchSection.appendChild(noMatchMessage);
      return currentMatchSection;
    }

    const matchToShow = this.announcement?.currentMatches?.[0] || this.announcement?.nextMatches?.[0];

    if (matchToShow) {
      const matchCard = Card({
        className: TournamentMatchesClassnames.currentMatchCard,
        content: this.createCurrentMatchCard(matchToShow)
      });
      currentMatchSection.appendChild(matchCard);
    } else {
      const noMatchMessage = Text({ as: 'p', className: TournamentMatchesClassnames.noMatchMessage, children: TournamentMatchesText.noMatchAnnounced });
      currentMatchSection.appendChild(noMatchMessage);
    }

    return currentMatchSection;
  }

  private createReadOnlyMatchCard(match: TournamentMatch): HTMLElement {
    const roundInfo = Text({
      as: 'p',
      className: TournamentMatchesClassnames.readOnlyRoundInfo,
      children: TournamentMatchesText.round(match.round)
    });

    const p1 = match.players?.[0];
    const p2 = match.players?.[1];
    const p1Name = p1 ? p1.alias : TournamentMatchesText.tbd;
    const p2Name = p2 ? p2.alias : TournamentMatchesText.tbd;

    const p1Span = Text({ as: 'span', className: '', children: p1Name });
    const vsSpan = Text({ as: 'span', className: TournamentMatchesClassnames.readOnlyVs, children: TournamentMatchesText.vs });
    const p2Span = Text({ as: 'span', className: '', children: p2Name });

    const playersDiv = Section({
      className: TournamentMatchesClassnames.readOnlyPlayers,
      children: [p1Span, vsSpan, p2Span]
    });

    let scoreDiv: HTMLElement | null = null;
    if ((match.status === 'finished' || match.status === 'completed') && match.game?.state?.players && p1 && p2) {
      const gamePlayers = (match.game.state.players as Array<{ id: number; score: number | string }>);
      const scoreP1 = gamePlayers.find(p => p.id === p1.id)?.score ?? 'X';
      const scoreP2 = gamePlayers.find(p => p.id === p2.id)?.score ?? 'X';
      scoreDiv = Text({
        as: 'div',
        className: TournamentMatchesClassnames.readOnlyScore,
        children: `${scoreP1} - ${scoreP2}`
      });
    }

    if ((match.status === 'finished' || match.status === 'completed') && match.winnerId) {
      const winnerSpan = Text({ as: 'span', className: TournamentMatchesClassnames.readOnlyWinnerIcon, children: TournamentMatchesText.winnerIcon });
      if (p1 && match.winnerId === p1.id) p1Span.appendChild(winnerSpan);
      if (p2 && match.winnerId === p2.id) p2Span.appendChild(winnerSpan);
    }

    const statusBadge = Badge({
      text: getMatchStatusText(match.status),
      color: getStatusColor(match.status),
      size: 'sm',
    });

    const children: HTMLElement[] = [roundInfo, playersDiv];
    if (scoreDiv) children.push(scoreDiv);
    children.push(statusBadge);

    return Section({
      className: TournamentMatchesClassnames.cardContainer,
      children
    });
  }

  private createCurrentMatchCard(match: TournamentMatch): HTMLElement {
    const title = Text({
      as: 'h4',
      className: TournamentMatchesClassnames.currentTitle,
      children: `${match.players[0].alias} vs ${match.players[1].alias}`
    });

    let scoreDiv: HTMLElement | null = null;
    if (match.game?.state?.players) {
      const scoreP1 = (match.game.state.players as Array<{ id: number; score: number | string }>).find(p => p.id === match.players[0].id)?.score ?? 0;
      const scoreP2 = (match.game.state.players as Array<{ id: number; score: number | string }>).find(p => p.id === match.players[1].id)?.score ?? 0;
      scoreDiv = Text({
        as: 'div',
        className: TournamentMatchesClassnames.currentScore,
        children: `${scoreP1} - ${scoreP2}`
      });
    }

    const statusBadge = Badge({
      text: getMatchStatusText(match.status),
      color: getStatusColor(match.status),
      size: 'sm',
    });

    const isOwner = this.isCurrentUserOwner();

    let actionElement: HTMLElement | null = null;
    if (match.status === 'ready' || match.status === 'pending' || match.status === 'announced') {
      const handleStart = () => {
        if (!this.isCurrentUserOwner()) return;
        void this.onStartGame(match, startButton);
      };

      const startButton = Button({
        text: TournamentMatchesText.startGame,
        className: TournamentMatchesClassnames.currentActionButton,
        onClick: handleStart,
      });

      if (!isOwner) {
        startButton.disabled = true;
        startButton.textContent = TournamentMatchesText.ownerOnlyStart;
        startButton.title = TournamentMatchesText.ownerOnlyTooltip;
        startButton.className = `${TournamentMatchesClassnames.currentActionButton} opacity-60 cursor-not-allowed`;
      }

      actionElement = startButton;
    } else if (match.status === 'in_progress') {
      const gameId = (match.game as { id: string | undefined })?.id || match.gameId;
      if (gameId) {
        actionElement = Button({
          text: TournamentMatchesText.joinGame,
          className: TournamentMatchesClassnames.currentActionButton,
          onClick: () => {
            this.onJoinGame(gameId, match);
          },
        });
      } else {
        actionElement = ErrorMessage({ message: TournamentMatchesText.missingGameId });
      }
    }

    const children: HTMLElement[] = [title];
    if (scoreDiv) children.push(scoreDiv);
    children.push(statusBadge);
    if (actionElement) children.push(actionElement);

    return Section({
      className: TournamentMatchesClassnames.cardContainer,
      children
    });
  }

  private getEmptyMatchesMessage(): string {
    if (this.tournament?.status === 'completed') {
      return TournamentMatchesText.emptyTournamentCompleted;
    }

    if (this.tournament?.status === 'started' || this.tournament?.status === 'in_progress') {
      return TournamentMatchesText.emptyMatchesGenerating;
    }

    return TournamentMatchesText.emptyMatchesPending;
  }

  destroy(): void {

  }

  private isCurrentUserOwner(): boolean {
    if (!this.tournament?.ownerId) {
      return false;
    }

    const currentUser = UserStore.getCurrentUser();
    if (!currentUser?.id) {
      return false;
    }

    const parsedUserId = parseInt(currentUser.id, 10);
    if (Number.isNaN(parsedUserId)) {
      return false;
    }

    return parsedUserId === this.tournament.ownerId;
  }
}
