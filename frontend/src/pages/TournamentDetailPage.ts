import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { PongGame } from '../components/PongGame.js';
import { Api } from '../utils/api.js';
import type { GameState } from '../components/PongGame.js';
import { Text } from '../components/ui/Text.js';
import { Card } from '../components/ui/Card.js';
import { Button } from '../components/ui/Button.js';
import { Section } from '../components/ui/Section.js';

interface Player {
  id: number;
  alias: string;
  userId?: number;
}

interface TournamentInfo {
  id: number;
  name: string;
  status: string;
  currentRound: number;
  winnerId?: number;
  createdAt: string;
  updatedAt: string;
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

export class TournamentDetailPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private tournamentId: number;
  private tournament: TournamentInfo | null = null;
  private announcement: AnnouncementData | null = null;
  private allMatches: TournamentMatch[] = [];
  private pongGame: PongGame | null = null;
  private api: Api;
  private isGameActive: boolean = false;
  private currentMatch: TournamentMatch | null = null;
  private readonly validTournamentSizes = [2, 4, 8, 16];

  private sidebar: HTMLElement;
  private matchesSection: HTMLElement;
  private gameContainer: HTMLElement;
  private currentMatchSection: HTMLElement;

  constructor(params?: Record<string, string>) {
    this.tournamentId = params?.id ? parseInt(params.id) : 1;
    this.element = document.createElement('div');
    this.element.className = 'min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col';

    this.api = new Api();
    this.header = new Header();
    this.footer = new Footer();

    this.sidebar = document.createElement('div');
    this.matchesSection = document.createElement('div');
    this.gameContainer = document.createElement('div');
    this.currentMatchSection = document.createElement('div');
  }

  async initialize(): Promise<HTMLElement> {
    await this.loadData();
    return this.render();
  }

  private async loadData(): Promise<void> {
    try {
      const tournamentData = await this.api.getTournamentById(this.tournamentId);
      if (!tournamentData) {
        throw new Error('Tournament data is null.');
      }
      this.tournament = tournamentData;

      if (this.tournament.status === 'ongoing') {
        try {
          this.announcement = (await this.api.getTournamentAnnouncement(this.tournamentId)) as unknown as AnnouncementData;
          const currentRoundMatchesResponse = await this.api.getTournamentCurrentRound(this.tournamentId);

          if (Array.isArray(currentRoundMatchesResponse)) {
            this.allMatches = currentRoundMatchesResponse as unknown as TournamentMatch[];
          } else if (typeof currentRoundMatchesResponse === 'object' && currentRoundMatchesResponse !== null && 'matches' in currentRoundMatchesResponse && Array.isArray((currentRoundMatchesResponse as Record<string, unknown>).matches)) {
            this.allMatches = (currentRoundMatchesResponse as { matches: TournamentMatch[] }).matches;
          } else {
            this.allMatches = [];
          }

          if (this.allMatches.length === 0 && this.announcement) {
            this.allMatches = [...this.announcement.currentMatches, ...this.announcement.nextMatches];
          }
        } catch (error) {
          console.error('Error loading tournament data:', error);
          this.announcement = null;
          this.allMatches = [];
        }
      } else {
        this.announcement = null;
        this.allMatches = [];
      }
    } catch (error) {
      console.error('Error loading tournament data:', error);
      this.element.innerHTML = '<p>Error loading tournament data.</p>';
    }
  }

  private isValidTournamentSize(playerCount: number): boolean {
    return this.validTournamentSizes.includes(playerCount);
  }

  private getNextValidSize(currentCount: number): number | null {
    return this.validTournamentSizes.find(size => size > currentCount) || null;
  }

  private getPreviousValidSize(currentCount: number): number | null {
    const validSizes = [...this.validTournamentSizes].reverse();
    return validSizes.find(size => size < currentCount) || null;
  }

  render(): HTMLElement {
    if (!this.tournament) {
      this.element.innerHTML = '';
      this.element.appendChild(this.header.render());
      const main = document.createElement('main');
      main.textContent = 'Loading tournament...';
      this.element.appendChild(main)
      this.element.appendChild(this.footer.render());
      return this.element;
    }

    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'grow flex';

    if (this.isGameActive) {
      this.renderGameContainer();
      main.appendChild(this.gameContainer);
    } else {
      this.renderSidebar();
      main.appendChild(this.sidebar);

      const rightContent = document.createElement('div');
      rightContent.className = 'flex-1 flex flex-col px-8 pt-8 min-w-0 max-w-6xl mx-auto border-t border-b border-r border-white/20';

      this.renderMatchesSection();
      rightContent.appendChild(this.matchesSection);

      this.renderCurrentMatchSection();
      rightContent.appendChild(this.currentMatchSection);

      main.appendChild(rightContent);
    }

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    return this.element;
  }

  private renderSidebar(): void {
    this.sidebar.innerHTML = '';
    this.sidebar.className = 'w-80 bg-[#232946] bg-opacity-90 border-r border-gray-200 p-6 overflow-y-auto text-gray-100';

    const backButton = Button({
      text: '← Back to Tournaments',
      className: 'mb-4 text-white hover:text-blue-300 flex items-center',
      onClick: () => {
        interface CustomWindow extends Window {
          router?: { navigate: (path: string) => void };
        }
        (window as CustomWindow).router?.navigate('/tournaments');
      }
    });

    const tournamentInfo = Card({
      className: 'mb-6 p-4 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md',
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({ as: 'h2', className: 'text-xl font-bold mb-2', children: this.tournament!.name }));
        const statusRow = document.createElement('div');
        statusRow.className = 'flex items-center gap-2 mb-2';
        const statusBadge = document.createElement('span');
        statusBadge.className = `px-2 py-1 rounded-full text-xs font-medium ${this.getStatusBadgeClass(this.tournament!.status)}`;
        statusBadge.textContent = this.getStatusText(this.tournament!.status);
        statusRow.appendChild(statusBadge);
        container.appendChild(statusRow);
        container.appendChild(Text({ as: 'p', className: 'text-gray-600 text-sm', children: `Round: ${this.tournament!.currentRound || 'Not started'}` }));
        return container;
      })()
    });

    const tournamentPlayersSection = this.renderTournamentPlayersSection();

    this.sidebar.appendChild(backButton);
    this.sidebar.appendChild(tournamentInfo);
    this.sidebar.appendChild(tournamentPlayersSection);

    if (this.tournament!.status === 'registration') {
      const currentPlayerCount = this.tournament?.players?.length || 0;
      if (currentPlayerCount < 16) {
        const registerPlayerSection = this.renderRegisterPlayerSection();
        this.sidebar.appendChild(registerPlayerSection);
      }
    } else {
      const startButton = this.sidebar.querySelector('.start-tournament-btn');
      if (startButton) {
        startButton.remove();
      }
    }
  }

  private renderTournamentPlayersSection(): HTMLElement {
    const players = this.tournament?.players || [];
    const section = Card({
      className: 'mb-6',
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({ as: 'h3', className: 'text-lg font-semibold mb-3 text-white', children: `Players (${players.length})` }));
        if (players.length === 0) {
          const emptyMessage = Text({ as: 'p', className: 'text-gray-700 text-sm bg-white rounded-lg p-3 border border-gray-200 shadow-sm', children: 'No players registered yet.' });
          container.appendChild(emptyMessage);
        } else {
          const playersContainer = document.createElement('div');
          playersContainer.className = 'flex flex-col gap-2';
          players.forEach(player => {
            const playerCard = this.renderTournamentPlayerCard(player);
            playersContainer.appendChild(playerCard);
          });
          container.appendChild(playersContainer);
        }
        if (this.tournament?.status === 'registration') {
          container.appendChild(this.renderTournamentSizeValidation(players.length));
        }
        return container;
      })()
    });
    return section;
  }

  private renderTournamentSizeValidation(playerCount: number): HTMLElement {
    const container = document.createElement('div');
    const isValid = this.isValidTournamentSize(playerCount);
    const nextSize = this.getNextValidSize(playerCount);
    const _prevSize = this.getPreviousValidSize(playerCount);

    const infoSection = document.createElement('div');
    infoSection.className = 'p-3 rounded-lg mt-4 bg-white border border-gray-200 shadow-sm';

    const validationMessage = document.createElement('div');
    validationMessage.className = 'text-sm text-center font-medium';

    if (playerCount === 0) {
      validationMessage.textContent = `Valid tournament sizes: ${this.validTournamentSizes.join(', ')} players`;
      validationMessage.className += ' text-gray-700';
    } else if (isValid) {
      validationMessage.textContent = `✓ Ready to start tournament with ${playerCount} players`;
      validationMessage.className += ' text-green-800 bg-green-100 px-2 py-1 rounded-md inline-block';
    } else {
      const remaining = nextSize ? nextSize - playerCount : 0;
      validationMessage.textContent = `✗ Needs ${remaining} more player(s) for the next size (${nextSize}). Valid sizes: 2, 4, 8, 16.`;
      validationMessage.className += ' text-yellow-800 bg-yellow-100 px-2 py-1 rounded-md';
    }

    infoSection.appendChild(validationMessage);

    if (this.tournament?.status === 'registration') {
      const startButton = document.createElement('button');
      startButton.className = 'start-tournament-btn mt-3 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
      startButton.textContent = `Start Tournament (${playerCount} players)`;
              startButton.addEventListener('click', () => void this.startTournament());
      container.appendChild(infoSection);
      container.appendChild(startButton);
    }

    return container;
  }

  private renderTournamentPlayerCard(player: Player): HTMLElement {
    const card = document.createElement('div');
    card.className = 'flex justify-between items-center p-2 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md';

    const playerInfo = document.createElement('div');
    playerInfo.className = 'flex items-center';

    const playerInitial = document.createElement('div');
    playerInitial.className = 'w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3';
    playerInitial.textContent = player.alias.charAt(0).toUpperCase();

    const playerName = document.createElement('span');
    playerName.className = 'font-medium';
    playerName.textContent = player.alias;

    playerInfo.appendChild(playerInitial);
    playerInfo.appendChild(playerName);

    if (this.tournament?.status === 'registration') {
      const removeButton = document.createElement('button');
      removeButton.className = 'text-red-600 hover:text-red-800 text-sm';
      removeButton.textContent = 'Remove';
      removeButton.addEventListener('click', () => void this.handleRemovePlayer(player));
      card.appendChild(playerInfo);
      card.appendChild(removeButton);
    } else {
      card.appendChild(playerInfo);
    }

    return card;
  }

  private renderRegisterPlayerSection(): HTMLElement {
    const section = Card({
      className: 'p-4 bg-white rounded-lg border border-gray-200 text-gray-800 shadow-md mt-6',
      content: (() => {
        const container = document.createElement('div');
        container.appendChild(Text({ as: 'h4', className: 'text-md font-semibold mb-3', children: 'Register New Player' }));
        const inputGroup = document.createElement('div');
        inputGroup.className = 'space-y-3';
        const aliasInput = document.createElement('input');
        aliasInput.type = 'text';
        aliasInput.placeholder = 'Player alias';
        aliasInput.className = 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-800';
        const registerButton = Button({
          text: 'Register Player',
          className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
          onClick: () => {
            const alias = aliasInput.value.trim();
            if (alias) {
              void this.registerPlayer(alias);
              aliasInput.value = '';
            }
          }
        });
        aliasInput.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
            const alias = aliasInput.value.trim();
            if (alias) {
              void this.registerPlayer(alias);
              aliasInput.value = '';
            }
          }
        });
        inputGroup.appendChild(aliasInput);
        inputGroup.appendChild(registerButton);
        container.appendChild(inputGroup);
        return container;
      })()
    });
    return section;
  }

  private async registerPlayer(alias: string): Promise<void> {
    if (!alias || alias.trim() === '') {
      this.showToast('Player name cannot be empty', 'error');
      return;
    }

    if (alias.length < 3 || alias.length > 20) {
      this.showToast('Player name must be between 3 and 20 characters', 'error');
      return;
    }

    const validNameRegex = /^[A-Za-z0-9_-]+$/;
    if (!validNameRegex.test(alias)) {
      this.showToast('Player name can only contain letters, numbers, underscores, and hyphens', 'error');
      return;
    }

    try {
      const result = await this.api.enrollInTournament(this.tournamentId.toString(), alias);
      if (result && this.tournament) {
        const newPlayer: Player = {
          id: (result as { id: number }).id || Date.now(),
          alias: alias
        };

        if (!this.tournament.players) {
          this.tournament.players = [];
        }
        this.tournament.players.push(newPlayer);

        this.showToast(`Player "${alias}" registered successfully!`, 'success');
        this.renderSidebar();
      } else {
        this.showToast('Failed to register player', 'error');
      }
    } catch (error: unknown) {
      console.error('Error registering player:', error);

            let errorMessage = 'Failed to register player';

      if (error instanceof Error) {
        try {
          const parsedError = JSON.parse(error.message) as Record<string, unknown>;
          if (typeof parsedError.error === 'string') {
            errorMessage = parsedError.error;
          }
        } catch {
          if (error.message.includes('already taken')) {
            errorMessage = `Alias "${alias}" is already taken in this tournament`;
          } else {
            errorMessage = error.message;
          }
        }
      } else if (typeof error === 'string') {
        try {
          const parsedError = JSON.parse(error) as Record<string, unknown>;
          if (typeof parsedError.error === 'string') {
            errorMessage = parsedError.error;
          }
        } catch {
          errorMessage = error;
        }
      }

      this.showToast(errorMessage, 'error');
    }
  }

  private async handleRemovePlayer(player: Player): Promise<void> {
    try {
      const success = await this.api.removePlayerFromTournament(this.tournamentId, player.id);
      if (success && this.tournament) {
        // 로컬 상태에서 플레이어 제거
        if (this.tournament.players) {
          this.tournament.players = this.tournament.players.filter(p => p.id !== player.id);
        }

        this.showToast(`Player "${player.alias}" removed successfully!`, 'success');
        this.renderSidebar();
      } else {
        this.showToast('Failed to remove player', 'error');
      }
    } catch (error: unknown) {
      console.error('Error removing player:', error);
      this.showToast('Failed to remove player', 'error');
    }
  }

  private async startTournament(): Promise<void> {
    const playerCount = this.tournament?.players?.length || 0;

    if (!this.isValidTournamentSize(playerCount)) {
      this.showToast(`Invalid tournament size! Must be exactly ${this.validTournamentSizes.join(', ')} players. Current: ${playerCount}`, 'error');
      return;
    }

    try {
      const success = await this.api.startTournament(this.tournamentId);
      if (success) {
        this.showToast('Tournament started successfully!', 'success');
        await this.loadData();
        this.render();
      } else {
        this.showToast('Failed to start tournament', 'error');
      }
    } catch (error: unknown) {
      console.error('Error starting tournament:', error);
      this.showToast('Failed to start tournament', 'error');
    }
  }

  private renderMatchesSection(): void {
    this.matchesSection.innerHTML = '';
    this.matchesSection.className = 'p-6 overflow-hidden bg-[#232946] bg-opacity-90 rounded-lg shadow-md border border-gray-200 mb-6';

    const title = Text({ as: 'h2', className: 'text-xl font-bold text-white mb-4', children: 'Tournament Matches' });
    this.matchesSection.appendChild(title);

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
      this.matchesSection.appendChild(emptyMessage);
      return;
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
    this.matchesSection.appendChild(scrollContainer);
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

  private getMatchStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'pending': return 'bg-gray-200 text-gray-700';
      case 'ready': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'finished': case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  private renderCurrentMatchSection(): void {
    this.currentMatchSection.innerHTML = '';
    this.currentMatchSection.className = 'p-6 flex justify-center items-center';

    if (!this.tournament) return;

    if (this.tournament.status === 'completed') {
      if (this.tournament.winnerId) {
        const winner = this.tournament.players?.find(p => p.id === this.tournament!.winnerId);
        const winnerName = winner ? winner.alias : `Player #${this.tournament.winnerId}`;
        const winnerCard = Card({
          className: 'text-center p-6 bg-green-50 border-2 border-green-200 rounded-lg',
          content: Text({ as: 'h3', className: 'text-2xl font-bold text-green-700', children: `🏆 ${winnerName} is the champion!` })
        });
        this.currentMatchSection.appendChild(winnerCard);
      }
      return;
    }

    if (!this.announcement) {
      const noMatchMessage = Text({ as: 'p', className: 'text-center text-gray-500', children: 'No matches available.' });
      this.currentMatchSection.appendChild(noMatchMessage);
      return;
    }

    const matchToShow = this.announcement?.currentMatches?.[0] || this.announcement?.nextMatches?.[0];

    if (matchToShow) {
      const matchCard = Card({
        className: 'bg-white p-6 rounded-lg shadow-md border border-gray-200 text-gray-800 flex flex-col items-center justify-center w-full min-w-0 mx-auto',
        content: this.createCurrentMatchCard(matchToShow)
      });
      this.currentMatchSection.appendChild(matchCard);
    } else {
      const noMatchMessage = Text({ as: 'p', className: 'text-center text-gray-500', children: 'No match announced.' });
      this.currentMatchSection.appendChild(noMatchMessage);
    }
  }

  private createCurrentMatchCard(match: TournamentMatch): HTMLElement {
    // Title row
    const title = Text({
      as: 'h4',
      className: 'font-semibold text-lg mb-2 text-center',
      children: `${match.players[0].alias} vs ${match.players[1].alias}`
    });

    // Score row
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

    // Status badge
    const statusBadge = Text({
      as: 'span',
      className: `text-xs px-2 py-1 rounded mb-2 ${this.getMatchStatusClass(match.status)}`,
      children: match.status
    });

    // Action button or message
    let actionElement: HTMLElement | null = null;
    if (match.status === 'ready' || match.status === 'pending' || match.status === 'announced') {
      actionElement = Button({
        text: 'Start Game',
        className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors w-full max-w-xs mt-4',
        onClick: () => {
          void this.handleStartGame(match, actionElement as HTMLButtonElement);
        }
      });
    } else if (match.status === 'in_progress') {
      const gameId = (match.game as { id: string | undefined })?.id || match.gameId;
      if (gameId) {
        actionElement = Button({
          text: 'Join Game',
          className: 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors w-full max-w-xs mt-4',
          onClick: () => {
            void this.startGame(gameId, match);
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

    // Compose card content using atomic components
    const children: HTMLElement[] = [title];
    if (scoreDiv) children.push(scoreDiv);
    children.push(statusBadge);
    if (actionElement) children.push(actionElement);

    return Section({
      className: 'flex flex-col items-center justify-center w-full min-w-0 mx-auto',
      children
    });
  }

  private renderGameContainer(): void {
    this.gameContainer.innerHTML = '';
    this.gameContainer.className = 'flex-1 flex flex-col items-center justify-center p-4';

    if (this.pongGame) {
      // Top button row
      const backButton = Button({
        text: '← Exit Game',
        className: 'bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md font-bold transition duration-200',
        onClick: () => void this.exitGame()
      });

      const resetButton = Button({
        text: '🔄 Reset Game',
        className: 'bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-md font-bold transition duration-200',
        onClick: () => {
          if (this.pongGame) {
            this.pongGame.resetGame();
            this.pongGame.startGame();
            this.showToast('Game reset to 0-0!', 'info');
          }
        }
      });

      const endButton = Button({
        text: '🏁 End Game',
        className: 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-bold transition duration-200',
        onClick: () => {
          if (this.pongGame) {
            const scores = this.pongGame.getScores();
            if (scores.left === scores.right) {
              this.showToast('Cannot end game with a tie score! Continue playing to determine a winner.', 'error');
              return;
            }
          }
          this.confirmEndGame();
        }
      });

      // Controls row as Section
      const gameControlsContainer = Section({
        className: 'flex gap-2',
        children: [resetButton, endButton]
      });

      // Top row as Section
      const topButtonContainer = Section({
        className: 'w-full max-w-4xl flex justify-between items-center mb-4',
        children: [backButton, gameControlsContainer]
      });

      // End button state update logic (unchanged)
      const updateEndButtonState = () => {
        if (this.pongGame) {
          const scores = this.pongGame.getScores();
          const isTied = scores.left === scores.right;

          endButton.disabled = isTied;
          if (isTied) {
            endButton.className = 'bg-gray-400 text-gray-600 px-4 py-2 rounded-md font-bold cursor-not-allowed';
            endButton.title = 'Cannot end game with a tie score';
          } else {
            endButton.className = 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-bold transition duration-200';
            endButton.title = 'End game with current scores';
          }
        }
      };
      setInterval(updateEndButtonState, 1000);
      updateEndButtonState();

      this.gameContainer.appendChild(topButtonContainer);

      // Game area as Card atom
      const gameElement = Card({
        className: 'w-full max-w-4xl',
        content: this.pongGame.render()
      });
      this.gameContainer.appendChild(gameElement);
    }
  }

  private startGame(gameId: string, match: TournamentMatch): void {
    this.isGameActive = true;
    this.currentMatch = match;

    const p1 = match.players[0];
    const p2 = match.players[1];

    // 매치에서 기존 점수 가져오기
    let p1InitialScore = 0;
    let p2InitialScore = 0;

    if (match.game?.state?.players) {
      const gameState = match.game.state as GameState;
      const p1Score = (gameState.players as Array<{ id: number; score: number | string }>).find(p => p.id === p1.id)?.score ?? 0;
      const p2Score = (gameState.players as Array<{ id: number; score: number | string }>).find(p => p.id === p2.id)?.score ?? 0;

      p1InitialScore = Number(p1Score);
      p2InitialScore = Number(p2Score);
    }

    this.pongGame = new PongGame({
      player1Name: p1.alias,
      player2Name: p2.alias,
      player1Color: 'blue',
      player2Color: 'red',
      winningScore: 5,
      initialPlayer1Score: p1InitialScore,
      initialPlayer2Score: p2InitialScore,
      player1Id: p1.id,
      player2Id: p2.id,
      showControls: true,
      showResetButton: false,
      gameId: gameId,
      onGameEnd: () => {
        void this.onGameEnd();
      },
      onGameComplete: async (winnerId: number) => {
        await this.handleMatchResult(match.id, winnerId);
        void this.onGameEnd();
      },
      onGameStateUpdate: async (gameState: GameState) => {
        await this.updateGameState(gameId, gameState);
      }
    });

    this.render();

    setTimeout(() => {
      this.pongGame?.startGame();
    }, 500);
  }

  private async updateGameState(gameId: string, gameState: GameState): Promise<void> {
    await this.api.updateGameState(gameId, gameState);
  }

  private async handleStartGame(match: TournamentMatch, button: HTMLButtonElement): Promise<void> {
    if (!this.tournament) return;

    button.textContent = 'Starting...';
    button.disabled = true;

    try {
      const response = await this.api.createGameForTournamentMatch(this.tournament.id, match.id);

      if (!response) {
        this.showToast('Failed to create game', 'error');
        button.textContent = 'Start Game';
        button.disabled = false;
        return;
      }

      const gameId = (response.game as { id: string })?.id || (response.match as { gameId: string })?.gameId;

      if (!gameId) {
        console.error('No gameId found in response:', response);
        this.showToast('Game created but no gameId in response', 'error');
        button.textContent = 'Start Game';
        button.disabled = false;
        return;
      }

      await this.api.startGame(gameId);
      void this.startGame(gameId, match);

    } catch (error: unknown) {
      console.error('Error creating/starting game:', error);
      this.showToast('Failed to start game', 'error');
      button.textContent = 'Start Game';
      button.disabled = false;
    }
  }

  private async handleMatchResult(matchId: string, winnerId: number): Promise<void> {
    await this.api.setMatchResult(this.tournamentId, matchId, winnerId);
    this.showToast('Match result recorded!', 'success');
    await this.loadData();
    this.render();
  }

  private async onGameEnd(): Promise<void> {
    this.showToast('Game ended! Returning to tournament...', 'info');
    this.isGameActive = false;
    if (this.pongGame) {
      this.pongGame.destroy();
      this.pongGame = null;
    }
    await this.loadData();
    this.render();
  }

  private confirmEndGame(): void {
    if (this.pongGame) {
      const scores = this.pongGame.getScores();
      if (scores.left === scores.right) {
        this.showToast('Cannot end game with a tie score! Continue playing to determine a winner.', 'error');
        return;
      }
    }

    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    const modalContent = document.createElement('div');
    modalContent.className = 'bg-white rounded-lg p-6 max-w-md mx-4 text-center shadow-md border border-gray-200 text-gray-800';

    const title = document.createElement('h3');
    title.className = 'text-xl font-bold mb-4 text-red-600';
    title.textContent = '⚠️ End Game Confirmation';

    const scores = this.pongGame ? this.pongGame.getScores() : { left: 0, right: 0 };
    const message = document.createElement('p');
    message.className = 'text-gray-700 mb-6';
    message.innerHTML = `Are you sure you want to end the current game?<br><br><strong>Current Score: ${scores.left} - ${scores.right}</strong><br><br>The current scores will be used as final results.`;

    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'flex gap-4 justify-center';

    const cancelButton = document.createElement('button');
    cancelButton.className = 'bg-gray-400 text-white font-bold py-2 px-3 rounded-md';
    cancelButton.textContent = 'Cancel';

    const confirmButton = document.createElement('button');
    confirmButton.className = 'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-3 rounded-md transition-colors';
    confirmButton.textContent = 'End Game';

    const closeModal = () => {
      document.body.removeChild(modal);
      document.removeEventListener('keydown', handleKeyDown);
    };

    const handleConfirm = () => {
      closeModal();
      if (this.pongGame) {
        const scores = this.pongGame.getScores();

        if (scores.left === scores.right) {
          this.showToast('Error: Cannot determine winner with tied scores!', 'error');
          return;
        }

        const winnerId = scores.left > scores.right ?
          this.pongGame.getPlayer1Id() || 0 :
          this.pongGame.getPlayer2Id() || 0;

        if (this.currentMatch) {
          void this.handleMatchResult(this.currentMatch.id, winnerId);
        }

        void this.onGameEnd();
      }
    };

        const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };

    cancelButton.addEventListener('click', closeModal);
    confirmButton.addEventListener('click', handleConfirm);

    document.addEventListener('keydown', handleKeyDown);

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);
    modalContent.appendChild(title);
    modalContent.appendChild(message);
    modalContent.appendChild(buttonContainer);
    modal.appendChild(modalContent);

    document.body.appendChild(modal);
    confirmButton.focus();
  }

  private async exitGame(): Promise<void> {
    if (this.pongGame) {
      this.pongGame.destroy();
      this.pongGame = null;
    }
    this.isGameActive = false;
    await this.loadData();
    this.render();
  }

  private getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'registration': return 'bg-yellow-100 text-yellow-800';
      case 'ongoing': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  private getStatusText(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  destroy(): void {
    if (this.pongGame) this.pongGame.destroy();
  }

  private showToast(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    const existingToast = document.querySelector('.custom-toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.className = 'custom-toast fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-md text-white';

    switch (type) {
      case 'success': toast.className += ' bg-green-500'; break;
      case 'error': toast.className += ' bg-red-500'; break;
      default: toast.className += ' bg-blue-500'; break;
    }
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
}
