import { Text } from '@shared/components/Text.js';
import { Card } from '@shared/components/Card.js';
import { Button } from '@shared/components/Button.js';
import { Section } from '@shared/components/Section.js';

interface Player {
  id: number;
  alias: string;
}

interface TournamentInfo {
  id: number;
  name: string;
  status: string;
  currentRound: number;
  winnerId?: number;
  players?: Player[];
}

interface TournamentMatch {
  id: string;
  round: number;
  players: Player[];
  winnerId?: number;
  status: string;
  nextMatchId?: string;
  gameId?: string;
  game?: {
    id: string;
    status: string;
    state?: Record<string, unknown>;
  };
}

interface AnnouncementData {
  currentMatches: TournamentMatch[];
  nextMatches: TournamentMatch[];
  round: number;
  totalRounds: number;
}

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
    const matchesSection = document.createElement('div');
    matchesSection.className = 'p-6 overflow-hidden bg-[#232946] bg-opacity-90 rounded-lg shadow-md border border-gray-200 mb-6';

    const title = Text({ as: 'h2', className: 'text-xl font-bold text-white mb-4', children: 'Tournament Matches' });
    matchesSection.appendChild(title);

    if (!Array.isArray(this.allMatches) || this.allMatches.length === 0) {
      const emptyMessage = Text({
        as: 'p',
        className: 'text-gray-500',
        children:
          this.tournament?.status === 'completed'
            ? 'Tournament has been completed!'
            : (this.tournament?.status === 'started' || this.tournament?.status === 'in_progress')
            ? 'Matches are being generated...'
            : 'Matches will appear here once the tournament starts.'
      });
      matchesSection.appendChild(emptyMessage);
      return matchesSection;
    }

    const scrollContainer = Section({
      className: 'flex overflow-x-auto overflow-y-hidden space-x-4 pb-4',
      children: [...this.allMatches]
        .sort((a, b) => a.round - b.round)
        .map(match =>
          Card({
            className: 'shrink-0 w-60 bg-white border border-gray-200 rounded-lg p-3 shadow-md flex flex-col items-center text-gray-800',
            content: this.createReadOnlyMatchCard(match)
          })
        )
    });
    matchesSection.appendChild(scrollContainer);
    return matchesSection;
  }

  renderCurrentMatchSection(): HTMLElement {
    const currentMatchSection = document.createElement('div');
    currentMatchSection.className = 'p-6 flex justify-center items-center';

    if (!this.tournament) return currentMatchSection;

    if (this.tournament.status === 'completed') {
      if (this.tournament.winnerId) {
        const winner = this.tournament.players?.find(p => p.id === this.tournament.winnerId);
        const winnerName = winner ? winner.alias : `Player #${this.tournament.winnerId}`;
        const winnerCard = Card({
          className: 'text-center p-6 bg-green-50 border-2 border-green-200 rounded-lg',
          content: Text({ as: 'h3', className: 'text-2xl font-bold text-green-700', children: `🏆 ${winnerName} is the champion!` })
        });
        currentMatchSection.appendChild(winnerCard);
      }
      return currentMatchSection;
    }

    if (!this.announcement) {
      const noMatchMessage = Text({ as: 'p', className: 'text-center text-gray-500', children: 'No matches available.' });
      currentMatchSection.appendChild(noMatchMessage);
      return currentMatchSection;
    }

    const matchToShow = this.announcement?.currentMatches?.[0] || this.announcement?.nextMatches?.[0];

    if (matchToShow) {
      const matchCard = Card({
        className: 'bg-white p-6 rounded-lg shadow-md border border-gray-200 text-gray-800 flex flex-col items-center justify-center w-full min-w-0 mx-auto',
        content: this.createCurrentMatchCard(matchToShow)
      });
      currentMatchSection.appendChild(matchCard);
    } else {
      const noMatchMessage = Text({ as: 'p', className: 'text-center text-gray-500', children: 'No match announced.' });
      currentMatchSection.appendChild(noMatchMessage);
    }

    return currentMatchSection;
  }

  private createReadOnlyMatchCard(match: TournamentMatch): HTMLElement {
    const roundInfo = Text({
      as: 'p',
      className: 'text-xs text-gray-500 mb-1 font-semibold',
      children: `Round ${match.round}`
    });

    const p1 = match.players?.[0];
    const p2 = match.players?.[1];
    const p1Name = p1 ? p1.alias : 'TBD';
    const p2Name = p2 ? p2.alias : 'TBD';

    const p1Span = Text({ as: 'span', className: '', children: p1Name });
    const vsSpan = Text({ as: 'span', className: 'font-normal text-gray-500 mx-2', children: ' vs ' });
    const p2Span = Text({ as: 'span', className: '', children: p2Name });

    const playersDiv = Section({
      className: 'font-semibold text-gray-800 text-sm my-2 flex flex-row items-center',
      children: [p1Span, vsSpan, p2Span]
    });

    let scoreDiv: HTMLElement | null = null;
    if ((match.status === 'finished' || match.status === 'completed') && match.game?.state?.players && p1 && p2) {
      const gamePlayers = (match.game.state.players as Array<{ id: number; score: number | string }>);
      const scoreP1 = gamePlayers.find(p => p.id === p1.id)?.score ?? 'X';
      const scoreP2 = gamePlayers.find(p => p.id === p2.id)?.score ?? 'X';
      scoreDiv = Text({
        as: 'div',
        className: 'text-center text-lg font-mono my-2',
        children: `${scoreP1} - ${scoreP2}`
      });
    }

    if ((match.status === 'finished' || match.status === 'completed') && match.winnerId) {
      const winnerSpan = Text({ as: 'span', className: 'text-lg ml-2', children: '🏆' });
      if (p1 && match.winnerId === p1.id) p1Span.appendChild(winnerSpan);
      if (p2 && match.winnerId === p2.id) p2Span.appendChild(winnerSpan);
    }

    const statusBadge = Text({
      as: 'div',
      className: `text-xs text-center px-2 py-0.5 rounded-full mt-2 inline-block ${this.getMatchStatusClass(match.status)}`,
      children: match.status.replace('_', ' ')
    });

    const children: HTMLElement[] = [roundInfo, playersDiv];
    if (scoreDiv) children.push(scoreDiv);
    children.push(statusBadge);

    return Section({
      className: 'flex flex-col items-center justify-center w-full min-w-0 mx-auto',
      children
    });
  }

  private createCurrentMatchCard(match: TournamentMatch): HTMLElement {
    const title = Text({
      as: 'h4',
      className: 'font-semibold text-lg mb-2 text-center',
      children: `${match.players[0].alias} vs ${match.players[1].alias}`
    });

    let scoreDiv: HTMLElement | null = null;
    if (match.game?.state?.players) {
      const scoreP1 = (match.game.state.players as Array<{ id: number; score: number | string }>).find(p => p.id === match.players[0].id)?.score ?? 0;
      const scoreP2 = (match.game.state.players as Array<{ id: number; score: number | string }>).find(p => p.id === match.players[1].id)?.score ?? 0;
      scoreDiv = Text({
        as: 'div',
        className: 'text-base font-mono mb-2',
        children: `${scoreP1} - ${scoreP2}`
      });
    }

    const statusBadge = Text({
      as: 'span',
      className: `text-xs px-2 py-1 rounded mb-2 ${this.getMatchStatusClass(match.status)}`,
      children: match.status
    });

    let actionElement: HTMLElement | null = null;
    if (match.status === 'ready' || match.status === 'pending' || match.status === 'announced') {
      actionElement = Button({
        text: 'Start Game',
        className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors w-full max-w-xs mt-4',
        onClick: () => {
          void this.onStartGame(match, actionElement as HTMLButtonElement);
        }
      });
    } else if (match.status === 'in_progress') {
      const gameId = (match.game as { id: string | undefined })?.id || match.gameId;
      if (gameId) {
        actionElement = Button({
          text: 'Join Game',
          className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors w-full max-w-xs mt-4',
          onClick: () => {
            this.onJoinGame(gameId, match);
          }
        });
      } else {
        actionElement = Text({
          as: 'p',
          className: 'mt-4 text-red-500 text-sm',
          children: 'Game ID is missing for this match.'
        });
      }
    }

    const children: HTMLElement[] = [title];
    if (scoreDiv) children.push(scoreDiv);
    children.push(statusBadge);
    if (actionElement) children.push(actionElement);

    return Section({
      className: 'flex flex-col items-center justify-center w-full min-w-0 mx-auto',
      children
    });
  }

  private getMatchStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'pending': return 'bg-gray-200 text-gray-700';
      case 'ready': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'finished': case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  destroy(): void {

  }
}
