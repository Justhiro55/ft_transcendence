import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { PongGame } from '../components/PongGame.js';
import { Api } from '../utils/api.js';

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
    state?: any;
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
    this.element.className = 'min-h-screen bg-gray-100 flex flex-col';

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
          this.announcement = await this.api.getTournamentAnnouncement(this.tournamentId);
          const currentRoundMatches = await this.api.getTournamentCurrentRound(this.tournamentId);

          console.log('API Response - currentRoundMatches:', currentRoundMatches);
          console.log('Type:', typeof currentRoundMatches);
          console.log('Is Array:', Array.isArray(currentRoundMatches));

          if (Array.isArray(currentRoundMatches)) {
            this.allMatches = currentRoundMatches;
            console.log('Using direct array, length:', this.allMatches.length);
          } else if (currentRoundMatches && typeof currentRoundMatches === 'object') {
            const response = currentRoundMatches as any;
            if ('matches' in response && Array.isArray(response.matches)) {
              this.allMatches = response.matches;
              console.log('Using matches property, length:', this.allMatches.length);
            } else {
              console.warn('Response object does not have matches array:', response);
              this.allMatches = [];
            }
          } else {
            console.warn('Current round matches is not an object or array:', currentRoundMatches);
            this.allMatches = [];
          }

          if (this.allMatches.length === 0 && this.announcement) {
            console.log('Fallback: using announcement matches');
            this.allMatches = [...this.announcement.currentMatches, ...this.announcement.nextMatches];
          }
        } catch (error) {
          console.warn('Failed to load tournament data:', error);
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
    main.className = 'flex-grow flex';

    if (this.isGameActive) {
      this.renderGameContainer();
      main.appendChild(this.gameContainer);
    } else {
      this.renderSidebar();
      main.appendChild(this.sidebar);

      const rightContent = document.createElement('div');
      rightContent.className = 'flex-1 flex flex-col min-w-0';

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
    this.sidebar.className = 'w-80 bg-gray-50 border-r border-gray-200 p-6 overflow-y-auto';

    const backButton = document.createElement('button');
    backButton.className = 'mb-4 text-blue-600 hover:text-blue-800 flex items-center';
    backButton.innerHTML = '← Back to Tournaments';
    backButton.addEventListener('click', () => {
      (window as any).router.navigate('/tournaments');
    });

    const tournamentInfo = document.createElement('div');
    tournamentInfo.className = 'mb-6 p-4 bg-white rounded-lg border';

    const tournamentName = document.createElement('h2');
    tournamentName.className = 'text-xl font-bold mb-2';
    tournamentName.textContent = this.tournament!.name;

    const tournamentStatus = document.createElement('div');
    tournamentStatus.className = 'flex items-center gap-2 mb-2';

    const statusBadge = document.createElement('span');
    statusBadge.className = `px-2 py-1 rounded-full text-xs font-medium ${this.getStatusBadgeClass(this.tournament!.status)}`;
    statusBadge.textContent = this.getStatusText(this.tournament!.status);

    const roundInfo = document.createElement('p');
    roundInfo.className = 'text-gray-600 text-sm';
    roundInfo.textContent = `Round: ${this.tournament!.currentRound || 'Not started'}`;

    tournamentStatus.appendChild(statusBadge);
    tournamentInfo.appendChild(tournamentName);
    tournamentInfo.appendChild(tournamentStatus);
    tournamentInfo.appendChild(roundInfo);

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
    const section = document.createElement('div');
    section.className = 'mb-6';
    const players = this.tournament?.players || [];

    const title = document.createElement('h3');
    title.className = 'text-lg font-semibold mb-3';
    title.textContent = `Players (${players.length})`;
    section.appendChild(title);

    if (players.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.className = 'text-gray-500 text-sm';
      emptyMessage.textContent = 'No players registered yet.';
      section.appendChild(emptyMessage);
    } else {
      const playersContainer = document.createElement('div');
      playersContainer.className = 'space-y-2';
      players.forEach(player => {
        const playerCard = this.renderTournamentPlayerCard(player);
        playersContainer.appendChild(playerCard);
      });
      section.appendChild(playersContainer);
    }

    if (this.tournament?.status === 'registration') {
      section.appendChild(this.renderTournamentSizeValidation(players.length));
    }

    return section;
  }

  private renderTournamentSizeValidation(playerCount: number): HTMLElement {
    const container = document.createElement('div');
    container.className = 'mt-4';

    const isValidSize = this.isValidTournamentSize(playerCount);
    const nextSize = this.getNextValidSize(playerCount);
    const prevSize = this.getPreviousValidSize(playerCount);

    const infoSection = document.createElement('div');
    infoSection.className = 'p-3 rounded-lg mb-3';

    if (playerCount === 0) {
      infoSection.className += ' bg-gray-50 border border-gray-200';
      const infoText = document.createElement('p');
      infoText.className = 'text-gray-600 text-sm text-center';
      infoText.textContent = `Valid tournament sizes: ${this.validTournamentSizes.join(', ')} players`;
      infoSection.appendChild(infoText);
    } else if (isValidSize) {
      infoSection.className += ' bg-green-50 border border-green-200';
      const successText = document.createElement('p');
      successText.className = 'text-green-800 text-sm text-center font-medium';
      successText.textContent = `✓ Ready to start tournament with ${playerCount} players`;
      infoSection.appendChild(successText);

      const startButton = document.createElement('button');
      startButton.className = 'start-tournament-btn mt-3 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
      startButton.textContent = `Start Tournament (${playerCount} players)`;
      startButton.addEventListener('click', () => this.startTournament());
      container.appendChild(infoSection);
      container.appendChild(startButton);
      return container;
    } else {
      infoSection.className += ' bg-yellow-50 border border-yellow-200';
      const warningText = document.createElement('p');
      warningText.className = 'text-yellow-800 text-sm text-center';

      const suggestions = [];
      if (nextSize) {
        const needed = nextSize - playerCount;
        suggestions.push(`Add ${needed} more to reach ${nextSize} players`);
      }
      if (prevSize) {
        const excess = playerCount - prevSize;
        suggestions.push(`Remove ${excess} to reach ${prevSize} players`);
      }

      warningText.textContent = suggestions.length > 0
        ? suggestions.join(', or ')
        : `Invalid size: ${playerCount}. Valid sizes: ${this.validTournamentSizes.join(', ')}`;

      infoSection.appendChild(warningText);

      const disabledButton = document.createElement('button');
      disabledButton.className = 'mt-3 w-full bg-gray-400 text-white font-bold py-2 px-4 rounded-md cursor-not-allowed';
      disabledButton.textContent = `Cannot start with ${playerCount} players`;
      disabledButton.disabled = true;
      container.appendChild(infoSection);
      container.appendChild(disabledButton);
      return container;
    }

    container.appendChild(infoSection);
    return container;
  }

  private renderTournamentPlayerCard(player: Player): HTMLElement {
    const card = document.createElement('div');
    card.className = 'flex justify-between items-center p-2 bg-white rounded border';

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
      removeButton.addEventListener('click', () => this.handleRemovePlayer(player));
      card.appendChild(playerInfo);
      card.appendChild(removeButton);
    } else {
      card.appendChild(playerInfo);
    }

    return card;
  }

  private renderRegisterPlayerSection(): HTMLElement {
    const section = document.createElement('div');
    section.className = 'p-4 bg-white rounded-lg border';

    const title = document.createElement('h4');
    title.className = 'text-md font-semibold mb-3';
    title.textContent = 'Register New Player';

    const inputGroup = document.createElement('div');
    inputGroup.className = 'space-y-3';

    const aliasInput = document.createElement('input');
    aliasInput.type = 'text';
    aliasInput.placeholder = 'Player alias';
    aliasInput.className = 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500';

    const registerButton = document.createElement('button');
    registerButton.className = 'w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    registerButton.textContent = 'Register Player';

    const handleRegister = () => {
      const alias = aliasInput.value.trim();
      if (alias) {
        this.registerPlayer(alias);
        aliasInput.value = '';
      }
    };

    registerButton.addEventListener('click', handleRegister);
    aliasInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') handleRegister();
    });

    inputGroup.appendChild(aliasInput);
    inputGroup.appendChild(registerButton);
    section.appendChild(title);
    section.appendChild(inputGroup);

    return section;
  }

  private async registerPlayer(alias: string): Promise<void> {
    try {
      const player = await this.api.registerPlayerForTournament(this.tournamentId, alias);
      if (player) {
        this.showToast(`Player "${alias}" registered successfully!`, 'success');
        await this.loadData();
        this.render();
      } else {
        this.showToast('Failed to register player. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error registering player:', error);
      this.showToast('Error registering player: ' + (error as Error).message, 'error');
    }
  }

  private async handleRemovePlayer(player: Player): Promise<void> {
    try {
      const success = await this.api.removePlayerFromTournament(this.tournamentId, player.id);
      if (success) {
        this.showToast(`Player "${player.alias}" removed successfully!`, 'success');
        await this.loadData();
        this.render();
      } else {
        this.showToast('Failed to remove player. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error removing player:', error);
      this.showToast('Error removing player: ' + (error as Error).message, 'error');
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
        this.showToast('Failed to start tournament. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error starting tournament:', error);
      this.showToast('Error starting tournament: ' + (error as Error).message, 'error');
    }
  }

  private renderMatchesSection(): void {
    this.matchesSection.innerHTML = '';
    this.matchesSection.className = 'p-6 overflow-hidden';

    const title = document.createElement('h2');
    title.className = 'text-xl font-bold text-gray-800 mb-4';
    title.textContent = 'Tournament Matches';
    this.matchesSection.appendChild(title);

    if (!Array.isArray(this.allMatches) || this.allMatches.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.className = 'text-gray-500';

      if (this.tournament?.status === 'completed') {
        emptyMessage.textContent = 'Tournament has been completed!';
      } else if (this.tournament?.status === 'started' || this.tournament?.status === 'in_progress') {
        emptyMessage.textContent = 'Matches are being generated...';
      } else {
        emptyMessage.textContent = 'Matches will appear here once the tournament starts.';
      }

      this.matchesSection.appendChild(emptyMessage);
      return;
    }

    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'flex overflow-x-auto overflow-y-hidden space-x-4 pb-4';
    scrollContainer.style.maxWidth = '100%';

    const sortedMatches = [...this.allMatches].sort((a, b) => a.round - b.round);
    sortedMatches.forEach(match => {
      const card = this.createReadOnlyMatchCard(match);
      scrollContainer.appendChild(card);
    });
    this.matchesSection.appendChild(scrollContainer);
  }

  private createReadOnlyMatchCard(match: TournamentMatch): HTMLElement {
    const card = document.createElement('div');
    card.className = 'flex-shrink-0 w-60 bg-gray-50 border border-gray-200 rounded-lg p-3 shadow-sm flex flex-col items-center';

    const roundInfo = document.createElement('p');
    roundInfo.className = 'text-xs text-gray-500 mb-1 font-semibold';
    roundInfo.textContent = `Round ${match.round}`;
    card.appendChild(roundInfo);

    const p1 = match.players?.[0];
    const p2 = match.players?.[1];
    const p1Name = p1 ? p1.alias : 'TBD';
    const p2Name = p2 ? p2.alias : 'TBD';

    const playersDiv = document.createElement('div');
    playersDiv.className = 'font-semibold text-gray-800 text-sm my-2';
    const p1Span = document.createElement('span');
    p1Span.textContent = p1Name;
    const vsSpan = document.createElement('span');
    vsSpan.textContent = ' vs ';
    vsSpan.className = 'font-normal text-gray-500';
    const p2Span = document.createElement('span');
    p2Span.textContent = p2Name;
    playersDiv.appendChild(p1Span);
    playersDiv.appendChild(vsSpan);
    playersDiv.appendChild(p2Span);
    card.appendChild(playersDiv);

    if (match.status === 'finished' || match.status === 'completed') {
        if (match.game?.state?.players && p1 && p2) {
            const scoreP1 = match.game.state.players.find((p: any) => p.id === p1.id)?.score ?? 'X';
            const scoreP2 = match.game.state.players.find((p: any) => p.id === p2.id)?.score ?? 'X';
            const scoreDiv = document.createElement('div');
            scoreDiv.className = 'text-center text-lg font-mono my-2';
            scoreDiv.textContent = `${scoreP1} - ${scoreP2}`;
            card.appendChild(scoreDiv);
        }
        if (match.winnerId) {
            const winnerSpan = document.createElement('span');
            winnerSpan.className = 'text-lg ml-2';
            winnerSpan.textContent = '🏆';
            if (p1 && match.winnerId === p1.id) p1Span.appendChild(winnerSpan);
            if (p2 && match.winnerId === p2.id) p2Span.appendChild(winnerSpan);
        }
    }

    const statusBadge = document.createElement('div');
    statusBadge.className = `text-xs text-center px-2 py-0.5 rounded-full mt-2 inline-block ${this.getMatchStatusClass(match.status)}`;
    statusBadge.textContent = match.status.replace('_', ' ');
    card.appendChild(statusBadge);

    return card;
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
    this.currentMatchSection.className = 'p-6';

    if (!this.tournament) return;

    if (this.tournament.status === 'completed') {
        if (this.tournament.winnerId) {
            const winner = this.tournament.players?.find(p => p.id === this.tournament!.winnerId);
            const winnerName = winner ? winner.alias : `Player #${this.tournament.winnerId}`;
            const winnerCard = this.createWinnerCard(winnerName);
            this.currentMatchSection.appendChild(winnerCard);
        }
        return;
    }

    if (!this.announcement) {
        const noMatchMessage = document.createElement('p');
        noMatchMessage.className = 'text-center text-gray-500';
        noMatchMessage.textContent = 'No matches available.';
        this.currentMatchSection.appendChild(noMatchMessage);
        return;
    }

    const matchToShow = this.announcement.currentMatches[0] || this.announcement.nextMatches[0];

    if (matchToShow) {
      const matchCard = this.createCurrentMatchCard(matchToShow);
      this.currentMatchSection.appendChild(matchCard);
    } else {
      const noMatchMessage = document.createElement('p');
      noMatchMessage.className = 'text-center text-gray-500';
      noMatchMessage.textContent = 'No match announced.';
      this.currentMatchSection.appendChild(noMatchMessage);
    }
  }

  private createWinnerCard(winnerName: string): HTMLElement {
    const card = document.createElement('div');
    card.className = 'text-center p-6 bg-green-50 border-2 border-green-200 rounded-lg';
    const winnerTitle = document.createElement('h3');
    winnerTitle.className = 'text-2xl font-bold text-green-700';
    winnerTitle.textContent = `🏆 ${winnerName} is the champion!`;
    card.appendChild(winnerTitle);
    return card;
  }

  private createCurrentMatchCard(match: TournamentMatch): HTMLElement {
    const card = document.createElement('div');
    card.className = 'bg-white p-6 rounded-lg shadow-md border border-blue-200';

    const p1 = match.players?.[0];
    const p2 = match.players?.[1];

    if (!p1 || !p2) {
      card.textContent = 'Waiting for player data...';
      return card;
    }

    const header = document.createElement('div');
    header.className = 'flex justify-between items-center mb-2';
    const title = document.createElement('h4');
    title.className = 'font-semibold';
    title.textContent = `${p1.alias} vs ${p2.alias}`;
    header.appendChild(title);

    if (match.game?.state?.players) {
        const scoreP1 = match.game.state.players.find((p: any) => p.id === p1.id)?.score ?? 0;
        const scoreP2 = match.game.state.players.find((p: any) => p.id === p2.id)?.score ?? 0;
        const scoreDiv = document.createElement('div');
        scoreDiv.className = 'text-sm font-mono';
        scoreDiv.textContent = `${scoreP1} - ${scoreP2}`;
        header.appendChild(scoreDiv);
    }
    card.appendChild(header);

    const statusBadge = document.createElement('span');
    statusBadge.className = `text-xs px-2 py-1 rounded ${this.getMatchStatusClass(match.status)}`;
    statusBadge.textContent = match.status;
    card.appendChild(statusBadge);

    if (match.status === 'ready' || match.status === 'pending' || match.status === 'announced') {
    const startButton = document.createElement('button');
        startButton.className = 'mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-md transition duration-200';
        startButton.textContent = 'Start Game';
        startButton.addEventListener('click', async () => {
            await this.handleStartGame(match, startButton);
        });
    card.appendChild(startButton);
    } else if (match.status === 'in_progress') {
        const gameId = match.gameId || match.game?.id;
        if (gameId) {
            const joinButton = document.createElement('button');
            joinButton.className = 'mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-md transition duration-200';
            joinButton.textContent = 'Join Game';
            joinButton.addEventListener('click', () => {
              this.startGame(gameId, match);
            });
            card.appendChild(joinButton);
        } else {
            const missingGameMessage = document.createElement('p');
            missingGameMessage.className = 'mt-4 text-red-500 text-sm';
            missingGameMessage.textContent = 'Game ID is missing for this match.';
            card.appendChild(missingGameMessage);
        }
    }

    return card;
  }

  private renderGameContainer(): void {
    this.gameContainer.innerHTML = '';
    this.gameContainer.className = 'flex-1';

    if (this.isGameActive && this.pongGame) {
      const gameTitle = document.createElement('h2');
      gameTitle.className = 'text-2xl font-bold text-center mb-4 text-gray-800';
      gameTitle.textContent = 'Tournament Match in Progress';
      this.gameContainer.appendChild(gameTitle);

      const topButtonContainer = document.createElement('div');
      topButtonContainer.className = 'mb-4 flex justify-between items-center';

      const backButton = document.createElement('button');
      backButton.className = 'bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md';
      backButton.textContent = '← Back to Tournament';
      backButton.addEventListener('click', () => {
        this.exitGame();
      });

      const gameControlsContainer = document.createElement('div');
      gameControlsContainer.className = 'flex gap-2';

      const resetButton = document.createElement('button');
      resetButton.className = 'bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-md font-bold transition duration-200';
      resetButton.textContent = '🔄 Reset Game';
      resetButton.addEventListener('click', async () => {
        if (this.pongGame) {
          console.log('Tournament reset button clicked - resetting game to 0-0');
          this.pongGame.resetGame();
          this.pongGame.startGame();

          // Show toast to indicate reset
          this.showToast('Game reset to 0-0!', 'info');
        }
      });

      const endButton = document.createElement('button');
      endButton.className = 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-bold transition duration-200';
      endButton.textContent = '🏁 End Game';
      endButton.addEventListener('click', () => {
        if (this.pongGame) {
          const scores = this.pongGame.getScores();
          if (scores.left === scores.right) {
            this.showToast('Cannot end game with a tie score! Continue playing to determine a winner.', 'error');
            return;
          }
        }
        this.confirmEndGame();
      });

      gameControlsContainer.appendChild(resetButton);
      gameControlsContainer.appendChild(endButton);

      const updateEndButtonState = () => {
        if (this.pongGame) {
          const scores = this.pongGame.getScores();
          const isTied = scores.left === scores.right;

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

      topButtonContainer.appendChild(backButton);
      topButtonContainer.appendChild(gameControlsContainer);
      this.gameContainer.appendChild(topButtonContainer);

      const gameElement = this.pongGame.render();
      this.gameContainer.appendChild(gameElement);
    }
  }

  private async startGame(gameId: string, match: TournamentMatch): Promise<void> {
    try {
      console.log('Starting UI for game:', gameId);
      this.isGameActive = true;
      this.currentMatch = match;

      const p1 = match.players[0];
      const p2 = match.players[1];

      console.log('Creating PongGame with players:', p1.alias, 'vs', p2.alias);

      this.pongGame = new PongGame({
        player1Name: p1.alias,
        player2Name: p2.alias,
        player1Color: 'blue',
        player2Color: 'red',
        winningScore: 5,
        player1Id: p1.id,
        player2Id: p2.id,
        showControls: true,
        showResetButton: false,
        gameId: gameId,
        onGameEnd: () => {
          this.onGameEnd();
        },
        onGameComplete: async (winnerId: number) => {
          await this.handleMatchResult(match.id, winnerId);
        },
        onGameStateUpdate: async (gameState: any) => {
          await this.updateGameState(gameId, gameState);
        }
      });

      console.log('PongGame created, rendering...');
      // Render first, then start the game
      this.render();

            console.log('UI rendered, starting game loop...');
      // Small delay to ensure backend state is properly set
      await new Promise(resolve => setTimeout(resolve, 500));

      this.pongGame.startGame();
      console.log('Game loop started successfully');

      // Wait a bit more for DOM elements to be fully rendered before restoring scores
      await new Promise(resolve => setTimeout(resolve, 200));

      // Check if there's existing game state to restore
      if (match.game?.state?.players) {
        const gameState = match.game.state;
        const p1Score = gameState.players.find((p: any) => p.id === p1.id)?.score ?? 0;
        const p2Score = gameState.players.find((p: any) => p.id === p2.id)?.score ?? 0;

        console.log('Restoring game state - scores:', p1Score, p2Score);

        // Restore scores from game state after DOM is fully rendered
        if (this.pongGame && typeof (this.pongGame as any).setScores === 'function') {
          (this.pongGame as any).setScores(p1Score, p2Score);
          console.log('Game scores restored successfully');

          // Double-check if DOM elements exist and update them manually if needed
          const leftScoreElement = document.getElementById('left-score');
          const rightScoreElement = document.getElementById('right-score');

          if (leftScoreElement && rightScoreElement) {
            leftScoreElement.textContent = String(p1Score);
            rightScoreElement.textContent = String(p2Score);
            console.log('DOM score elements updated manually');
          } else {
            console.warn('Score DOM elements not found after delay');
          }
        } else {
          console.warn('PongGame setScores method not available');
        }
      }
    } catch (error) {
      console.error('Failed to start game UI:', error);
      this.isGameActive = false;
      this.render();
      // Re-throw the error so handleStartGame can catch it
      throw error;
    }
  }

  private async updateGameState(gameId: string, gameState: any): Promise<void> {
    try {
      await this.api.updateGameState(gameId, gameState);
    } catch (error) {
      console.error('Failed to update game state:', error);

      // If the game is not in playing status, try to start it first
      if (error instanceof Error && error.message.includes('not in playing status')) {
        console.log('Game not in playing status, attempting to start game first...');
        try {
          await this.api.startGame(gameId);
          console.log('Game started successfully, retrying state update...');
          // Retry the state update
          await this.api.updateGameState(gameId, gameState);
        } catch (retryError) {
          console.error('Failed to start game or retry state update:', retryError);
        }
      }
    }
  }

  private async handleStartGame(match: TournamentMatch, button: HTMLButtonElement): Promise<void> {
    if (!this.tournament) return;

    button.textContent = 'Starting...';
    button.disabled = true;

    try {
      console.log('Creating game for match:', match.id);
      console.log('Tournament ID:', this.tournament.id);
      console.log('Match data:', match);

      // Create game
      const game = await this.api.createGameForTournamentMatch(this.tournament.id, match.id);
      console.log('Create game response:', game);

      if (!game) {
        this.showToast('Failed to create game', 'error');
        button.textContent = 'Start Game';
        button.disabled = false;
        return;
      }

      // Game response now contains both match and game objects
      const gameId = game.game?.id;
      if (!gameId) {
        console.error('No gameId found in response:', game);
        this.showToast('Game created but no gameId in response', 'error');
        button.textContent = 'Start Game';
        button.disabled = false;
        return;
      }

      console.log('Game created with ID:', gameId, 'Starting game...');
      // Start game
      await this.api.startGame(gameId);

      console.log('Game started, launching UI...');
      // Start UI
      await this.startGame(gameId, match);

      console.log('Game UI started successfully');
      // Don't restore button if successful - we're now in game mode

    } catch (error) {
      console.error('Error in handleStartGame:', error);
      console.error('Error details:', {
        message: (error as any)?.message,
        status: (error as any)?.status,
        response: (error as any)?.response
      });
      this.showToast('Failed to start game: ' + (error as Error).message, 'error');
      // Only restore button on error
      button.textContent = 'Start Game';
      button.disabled = false;
    }
  }

  private async handleMatchResult(matchId: string, winnerId: number): Promise<void> {
    try {
      await this.api.setMatchResult(this.tournamentId, matchId, winnerId);
      this.showToast('Match result recorded!', 'success');
    } catch (error) {
      console.error('Failed to record match result:', error);
      this.showToast('Failed to record match result: ' + (error as Error).message, 'error');
    }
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

    const modalContent = document.createElement('div');
    modalContent.className = 'bg-white rounded-lg p-6 max-w-md mx-4 text-center shadow-2xl';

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
    cancelButton.className = 'bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md';
    cancelButton.textContent = 'Cancel';
    cancelButton.addEventListener('click', () => {
      document.body.removeChild(modal);
    });

        const confirmButton = document.createElement('button');
    confirmButton.className = 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md';
    confirmButton.textContent = 'End Game';
    confirmButton.addEventListener('click', async () => {
      document.body.removeChild(modal);
      if (this.pongGame) {
        const scores = this.pongGame.getScores();

        if (scores.left === scores.right) {
          this.showToast('Error: Cannot determine winner with tied scores!', 'error');
          return;
        }

        const winnerId = scores.left > scores.right ?
          (this.pongGame as any).config.player1Id :
          (this.pongGame as any).config.player2Id;

        if (this.currentMatch) {
          await this.handleMatchResult(this.currentMatch.id, winnerId);
        }

        await this.onGameEnd();
      }
    });

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);
    modalContent.appendChild(title);
    modalContent.appendChild(message);
    modalContent.appendChild(buttonContainer);
    modal.appendChild(modalContent);

    document.body.appendChild(modal);
  }

  private exitGame(): void {
    if (this.pongGame) {
      this.pongGame.destroy();
      this.pongGame = null;
    }
    this.isGameActive = false;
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
