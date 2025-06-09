import { Api } from '../utils/api.js';

interface TournamentPlayer {
  id: number;
  alias: string;
  displayName?: string;
}

interface TournamentData {
  id: number;
  name: string;
  status: string;
  currentRound: number;
  winnerId?: number;
  createdAt: string;
  updatedAt: string;
  players?: TournamentPlayer[];
  matches?: TournamentMatch[];
  nextMatch?: TournamentNextMatch | null;
}

interface TournamentNextMatch {
  id: string;
  round: number;
  players: TournamentPlayer[];
  status: string;
  winnerId?: number;
  nextMatchId?: string;
}

interface TournamentMatch {
  id: string;
  round: number;
  playerIds: number[];
  players?: TournamentPlayer[];
  winnerId?: number;
  status: string;
  player1?: TournamentPlayer;
  player2?: TournamentPlayer;
  winner?: TournamentPlayer;
  gameId?: string;
  game?: {
    id: string;
    status: string;
    state?: ActiveGame['state'];
  };
}

interface ActiveGame {
  id: string;
  matchId: string;
  status: string;
  players?: number[];
  player1Name: string;
  player2Name: string;
  player1Score: number;
  player2Score: number;
  winner?: number;
  state?: {
    players: Array<{ id: number; score: number }>;
    ball?: { x: number; y: number; velocityX: number; velocityY: number };
    lastUpdate?: string;
  };
}

export class Tournament {
  private element: HTMLElement;
  private players: TournamentPlayer[] = [];
  private currentTournament: TournamentData | null = null;
  private matches: TournamentMatch[] = [];
  private elementRegister: HTMLDivElement;
  private elementMatches: HTMLDivElement;
  private elementCurrentMatch: HTMLDivElement;

  private currentGame: any = null;
  private api: Api;
  private announcement: any = null;
  private nextMatch: any = null;
  private currentRoundMatches: any[] = [];
  private activeGames: ActiveGame[] = [];
  private readonly validTournamentSizes = [2, 4, 8, 16, 32];

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'bg-white rounded-lg shadow-md p-6 mb-6';

    this.api = new Api();
    this.elementRegister = document.createElement('div');
    this.elementMatches = document.createElement('div');
    this.elementCurrentMatch = document.createElement('div');

    this.loadTournaments();
  }

  private async loadTournaments(): Promise<void> {
    try {
      const tournaments = await this.api.getAllTournaments();
      console.log('Loaded tournaments:', tournaments);

      const activeTournament = tournaments.find(t => t.status === 'ongoing' || t.status === 'registration');
      console.log('Active tournament found:', activeTournament);

      if (activeTournament) {
        this.currentTournament = await this.api.getTournamentById(activeTournament.id);
        console.log('Current tournament details:', this.currentTournament);

        if (this.currentTournament) {
          this.players = this.currentTournament.players || [];
          console.log('Tournament players:', this.players);

          await this.loadData();
        }
      }

      this.render();
    } catch (error) {
      console.error('Error loading tournaments:', error);
    }
  }

  private async loadData(): Promise<void> {
    if (!this.currentTournament) return;

    try {
      console.log('Loading tournament data for ID:', this.currentTournament.id);

      if (this.currentTournament.status === 'ongoing') {
        try {
          this.announcement = await this.api.getTournamentAnnouncement(this.currentTournament.id);
        } catch (error) {
          console.log('No announcement available:', error);
          this.announcement = null;
        }

        this.nextMatch = this.currentTournament.nextMatch || null;

        this.currentRoundMatches = this.currentTournament.matches ?
          this.currentTournament.matches.filter(match => match.round === this.currentTournament!.currentRound) : [];

        await this.loadActiveGamesFromCurrentRound();
      } else {
        this.announcement = null;
        this.nextMatch = null;
        this.currentRoundMatches = [];
      }

      this.matches = this.currentTournament.matches || [];

    } catch (error) {
      console.error('Error loading tournament data:', error);
    }
  }

  private async loadActiveGamesFromCurrentRound(): Promise<void> {
    if (!this.currentTournament) return;

    try {
      const currentRoundMatches = await this.api.getTournamentCurrentRound(this.currentTournament.id);
      console.log('Current round matches:', currentRoundMatches);

      if (currentRoundMatches && Array.isArray(currentRoundMatches)) {
        const gamesWithMatchData: ActiveGame[] = [];

        for (const match of currentRoundMatches) {
          if (match.gameId && (match.status === 'playing' || match.status === 'waiting')) {
            try {
              const gameData = await this.api.getGameById(match.gameId);
              console.log(`Game data for match ${match.id}:`, gameData);

              if (gameData && (gameData.status === 'playing' || gameData.status === 'waiting')) {
                gamesWithMatchData.push({
                  id: gameData.id,
                  matchId: match.id,
                  status: gameData.status,
                  players: gameData.players,
                  player1Name: match.player1?.displayName || match.player1?.alias || 'Unknown',
                  player2Name: match.player2?.displayName || match.player2?.alias || 'Unknown',
                  player1Score: gameData.state?.players?.[0]?.score || 0,
                  player2Score: gameData.state?.players?.[1]?.score || 0,
                  winner: gameData.winner,
                  state: gameData.state
                });
              }
            } catch (error) {
              console.log(`Could not load game data for match ${match.id}:`, error);
            }
          }
        }

        this.activeGames = gamesWithMatchData.slice(0, 1);
        console.log('Active games loaded:', this.activeGames);
      }
    } catch (error) {
      console.error('Error loading active games from current round:', error);
      this.activeGames = [];
    }
  }

  public render(): HTMLElement {
    this.element.innerHTML = '';

    const title = document.createElement('h2');
    title.className = 'text-2xl font-bold mb-4';
    title.textContent = 'Pong Tournament';

    if (this.currentTournament) {
      const tournamentInfo = document.createElement('div');
      tournamentInfo.className = 'mb-4 p-3 bg-blue-50 rounded-lg';

      const tournamentName = document.createElement('h3');
      tournamentName.className = 'text-lg font-semibold text-blue-800';
      tournamentName.textContent = `Current Tournament: ${this.currentTournament.name}`;

      const tournamentStatus = document.createElement('p');
      tournamentStatus.className = 'text-blue-600';
      const statusText = this.currentTournament.status === 'registration' ? 'registration' : this.currentTournament.status;
      const roundText = this.currentTournament.currentRound || 'Not started';
      tournamentStatus.textContent = `Status: ${statusText} | Round: ${roundText}`;

      tournamentInfo.appendChild(tournamentName);
      tournamentInfo.appendChild(tournamentStatus);

      this.element.appendChild(title);
      this.element.appendChild(tournamentInfo);

      if (this.currentTournament.status === 'ongoing') {
        this.renderActiveGamesSection();
        this.renderNextMatchSection();
      }
    } else {
      this.element.appendChild(title);
    }

    this.renderRegistrationSection();
    this.renderMatchesSection();
    this.renderCurrentMatchSection();

    this.element.appendChild(this.elementRegister);
    this.element.appendChild(this.elementMatches);
    this.element.appendChild(this.elementCurrentMatch);

    return this.element;
  }

  private renderActiveGamesSection(): void {
    const activeGamesSection = document.createElement('div');
    activeGamesSection.className = 'mb-6 p-4 border border-green-200 rounded-lg bg-green-50';

    const title = document.createElement('h3');
    title.className = 'text-lg font-semibold mb-3 text-green-800';
    title.textContent = 'Active Games';

    if (this.activeGames.length === 0) {
      const noGames = document.createElement('p');
      noGames.className = 'text-green-600';
      noGames.textContent = 'No active games. Check Tournament Matches to start the next game.';

      activeGamesSection.appendChild(title);
      activeGamesSection.appendChild(noGames);
    } else {
      const gamesList = document.createElement('div');
      gamesList.className = 'space-y-3';

      this.activeGames.forEach(game => {
        const gameCard = this.createActiveGameCard(game);
        gamesList.appendChild(gameCard);
      });

      activeGamesSection.appendChild(title);
      activeGamesSection.appendChild(gamesList);
    }

    this.element.appendChild(activeGamesSection);
  }

  private createActiveGameCard(game: ActiveGame): HTMLElement {
    const card = document.createElement('div');
    card.className = 'bg-white p-4 rounded-lg border border-green-300 shadow-sm';

    const players = document.createElement('div');
    players.className = 'text-lg font-semibold text-center mb-2';
    players.textContent = `${game.player1Name} vs ${game.player2Name}`;

    const scores = document.createElement('div');
    scores.className = 'text-center text-gray-600 mb-2';
    scores.textContent = `Score: ${game.player1Score} - ${game.player2Score}`;

    const status = document.createElement('div');
    status.className = 'text-center';

    const statusSpan = document.createElement('span');
    statusSpan.className = game.status === 'playing'
      ? 'bg-green-100 text-green-800 px-2 py-1 rounded text-sm'
      : 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-sm';
    statusSpan.textContent = game.status === 'playing' ? 'In Progress' : 'Waiting to Start';

    status.appendChild(statusSpan);

    const playButton = document.createElement('button');
    playButton.className = 'mt-3 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition duration-200';
    playButton.textContent = game.status === 'playing' ? 'Continue Game' : 'Start Game';

    playButton.addEventListener('click', () => {
      this.joinGame(game);
    });

    card.appendChild(players);
    card.appendChild(scores);
    card.appendChild(status);
    card.appendChild(playButton);

    return card;
  }

  private renderNextMatchSection(): void {
    if (!this.announcement || !this.announcement.nextMatches || this.announcement.nextMatches.length === 0) {
      return;
    }

    const nextMatchSection = document.createElement('div');
    nextMatchSection.className = 'mb-6 p-4 border border-blue-200 rounded-lg bg-blue-50';

    const title = document.createElement('h3');
    title.className = 'text-lg font-semibold mb-3 text-blue-800';
    title.textContent = 'Next Match';

    const nextMatch = this.announcement.nextMatches[0];

    const matchCard = document.createElement('div');
    matchCard.className = 'bg-white p-4 rounded-lg border border-blue-300';

    const players = document.createElement('div');
    players.className = 'text-lg font-semibold text-center mb-2';
    players.textContent = `${nextMatch.player1?.displayName || nextMatch.player1?.alias || 'TBD'} vs ${nextMatch.player2?.displayName || nextMatch.player2?.alias || 'TBD'}`;

    const round = document.createElement('div');
    round.className = 'text-center text-gray-600 mb-3';
    round.textContent = `Round ${nextMatch.round}`;

    const startButton = document.createElement('button');
    startButton.className = 'w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition duration-200';
    startButton.textContent = 'Start Match';

    startButton.addEventListener('click', async () => {
      await this.startMatch(nextMatch);
    });

    matchCard.appendChild(players);
    matchCard.appendChild(round);
    matchCard.appendChild(startButton);

    nextMatchSection.appendChild(title);
    nextMatchSection.appendChild(matchCard);

    this.element.appendChild(nextMatchSection);
  }

  private async joinGame(game: ActiveGame): Promise<void> {
    try {
      console.log('Joining game:', game.id);
      (window as any).router.navigate(`/game/${game.id}`);
    } catch (error) {
      console.error('Error joining game:', error);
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

  private renderRegistrationSection(): void {
    this.elementRegister.innerHTML = '';
    this.elementRegister.className = 'mb-6 p-4 border border-gray-200 rounded-lg';

    const registerTitle = document.createElement('h3');
    registerTitle.className = 'text-xl font-semibold mb-3';
    registerTitle.textContent = this.currentTournament ? 'Manage Tournament' : 'Create New Tournament';

    if (!this.currentTournament) {
      const createForm = document.createElement('form');
      createForm.className = 'flex gap-2 mb-4';

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.placeholder = 'Tournament name';
      nameInput.className = 'flex-grow px-4 py-2 border border-gray-300 rounded-md';
      nameInput.required = true;

      const createButton = document.createElement('button');
      createButton.type = 'submit';
      createButton.className = 'bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700';
      createButton.textContent = 'Create Tournament';

      createForm.appendChild(nameInput);
      createForm.appendChild(createButton);

      createForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (nameInput.value.trim()) {
          await this.createTournament(nameInput.value.trim());
          nameInput.value = '';
        }
      });

      this.elementRegister.appendChild(registerTitle);
      this.elementRegister.appendChild(createForm);
    } else {
      this.elementRegister.appendChild(registerTitle);
    }

    if (this.currentTournament && this.currentTournament.status === 'registration') {
      const addPlayerSection = document.createElement('div');
      addPlayerSection.className = 'mb-4';

      const addPlayerTitle = document.createElement('h4');
      addPlayerTitle.className = 'text-lg font-medium mb-2';
      addPlayerTitle.textContent = 'Register Player for Tournament';

      const addPlayerForm = document.createElement('form');
      addPlayerForm.className = 'flex gap-2 mb-4';

      const aliasInput = document.createElement('input');
      aliasInput.type = 'text';
      aliasInput.placeholder = 'Enter player alias';
      aliasInput.className = 'flex-grow px-4 py-2 border border-gray-300 rounded-md';
      aliasInput.required = true;
      aliasInput.pattern = '[a-zA-Z0-9_-]{3,20}';
      aliasInput.title = 'Alias must be 3-20 characters and contain only letters, numbers, underscores and hyphens';

      const addButton = document.createElement('button');
      addButton.type = 'submit';
      addButton.className = 'bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700';
      addButton.textContent = 'Register Player';

      addPlayerForm.appendChild(aliasInput);
      addPlayerForm.appendChild(addButton);

      addPlayerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (aliasInput.value.trim()) {
          await this.registerPlayerForTournament(aliasInput.value.trim());
          aliasInput.value = '';
        }
      });

      const errorMessage = document.createElement('div');
      errorMessage.className = 'text-red-500 text-sm mt-1 hidden';
      errorMessage.id = 'registration-error';

      addPlayerSection.appendChild(addPlayerTitle);
      addPlayerSection.appendChild(addPlayerForm);
      addPlayerSection.appendChild(errorMessage);
      this.elementRegister.appendChild(addPlayerSection);
    }

    const playerList = document.createElement('div');
    playerList.className = 'mb-4';

    const playersTitle = document.createElement('h4');
    playersTitle.className = 'text-lg font-medium mb-2';
    playersTitle.textContent = `Registered Players (${this.players.length})`;

    const playersContainer = document.createElement('div');
    playersContainer.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2';

    this.players.forEach(player => {
      const playerItem = document.createElement('div');
      playerItem.className = 'flex items-center justify-between bg-gray-50 px-3 py-2 rounded-md';

      const playerName = document.createElement('span');
      playerName.textContent = player.displayName || player.alias;
      playerName.className = 'text-gray-700';

      playerItem.appendChild(playerName);

      if (this.currentTournament?.status === 'registration') {
        const removeButton = document.createElement('button');
        removeButton.className = 'text-red-500 hover:text-red-700 text-sm';
        removeButton.textContent = '✕';
        removeButton.addEventListener('click', () => this.removePlayerFromTournament(player.id));
        playerItem.appendChild(removeButton);
      }

      playersContainer.appendChild(playerItem);
    });

    playerList.appendChild(playersTitle);
    playerList.appendChild(playersContainer);
    this.elementRegister.appendChild(playerList);

    if (this.currentTournament?.status === 'registration') {
      this.renderTournamentControls();
    }
  }

  private renderTournamentControls(): void {
    const currentPlayerCount = this.players.length;
    const isValidSize = this.isValidTournamentSize(currentPlayerCount);

    const controlsSection = document.createElement('div');
    controlsSection.className = 'mt-4 p-4 rounded-lg border';

    const titleSection = document.createElement('div');
    titleSection.className = 'mb-3';

    const title = document.createElement('h4');
    title.className = 'text-lg font-semibold mb-1';
    title.textContent = 'Tournament Size Validation';

    const validSizesInfo = document.createElement('p');
    validSizesInfo.className = 'text-sm text-gray-600';
    validSizesInfo.textContent = `Valid sizes: ${this.validTournamentSizes.join(', ')} players`;

    titleSection.appendChild(title);
    titleSection.appendChild(validSizesInfo);

    if (currentPlayerCount === 0) {
      controlsSection.className += ' border-gray-300 bg-gray-50';

      const emptyMessage = document.createElement('p');
      emptyMessage.className = 'text-gray-600 text-center mt-2';
      emptyMessage.textContent = 'Register players to start tournament';

      controlsSection.appendChild(titleSection);
      controlsSection.appendChild(emptyMessage);
    } else if (isValidSize) {
      controlsSection.className += ' border-green-300 bg-green-50';

      const successMessage = document.createElement('div');
      successMessage.className = 'flex items-center text-green-700 mb-3';
      successMessage.innerHTML = `
        <span class="mr-2">✅</span>
        <span>Ready to start tournament with ${currentPlayerCount} players</span>
      `;

      const startButton = document.createElement('button');
      startButton.className = 'w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition duration-200';
      startButton.textContent = `Start Tournament (${currentPlayerCount} players)`;
      startButton.addEventListener('click', () => this.startTournament());

      controlsSection.appendChild(titleSection);
      controlsSection.appendChild(successMessage);
      controlsSection.appendChild(startButton);
    } else {
      controlsSection.className += ' border-yellow-300 bg-yellow-50';

      const warningMessage = document.createElement('div');
      warningMessage.className = 'flex items-center text-yellow-700 mb-2';
      warningMessage.innerHTML = `
        <span class="mr-2">⚠️</span>
        <span>Invalid tournament size: ${currentPlayerCount} players</span>
      `;

      const suggestionText = document.createElement('p');
      suggestionText.className = 'text-yellow-700 text-sm mb-3';

      const nextValidSize = this.getNextValidSize(currentPlayerCount);
      const prevValidSize = this.getPreviousValidSize(currentPlayerCount);

      if (nextValidSize && prevValidSize) {
        const playersNeeded = nextValidSize - currentPlayerCount;
        const playersToRemove = currentPlayerCount - prevValidSize;
        suggestionText.textContent = `Add ${playersNeeded} more for ${nextValidSize} players, or remove ${playersToRemove} for ${prevValidSize} players`;
      } else if (nextValidSize) {
        const playersNeeded = nextValidSize - currentPlayerCount;
        suggestionText.textContent = `Add ${playersNeeded} more players to reach ${nextValidSize} players`;
      } else if (prevValidSize) {
        const playersToRemove = currentPlayerCount - prevValidSize;
        suggestionText.textContent = `Remove ${playersToRemove} players to reach ${prevValidSize} players`;
      } else {
        suggestionText.textContent = `Maximum tournament size is ${Math.max(...this.validTournamentSizes)} players`;
      }

      const disabledButton = document.createElement('button');
      disabledButton.className = 'w-full bg-gray-400 text-gray-600 font-bold py-3 px-4 rounded-lg cursor-not-allowed';
      disabledButton.textContent = 'Cannot Start Tournament';
      disabledButton.disabled = true;

      controlsSection.appendChild(titleSection);
      controlsSection.appendChild(warningMessage);
      controlsSection.appendChild(suggestionText);
      controlsSection.appendChild(disabledButton);
    }

    this.elementRegister.appendChild(controlsSection);
  }

  private renderMatchesSection(): void {
    this.elementMatches.innerHTML = '';
    this.elementMatches.className = 'mb-6 p-4 border border-gray-200 rounded-lg';

    const matchesTitle = document.createElement('h3');
    matchesTitle.className = 'text-xl font-semibold mb-3';
    matchesTitle.textContent = 'Tournament Matches';

    if (!this.currentTournament || this.currentTournament.status === 'registration') {
      const noMatches = document.createElement('p');
      noMatches.className = 'text-gray-500';
      noMatches.textContent = 'Tournament hasn\'t started yet.';

      this.elementMatches.appendChild(matchesTitle);
      this.elementMatches.appendChild(noMatches);
      return;
    }

    const sequentialNote = document.createElement('div');
    sequentialNote.className = 'mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg';
    sequentialNote.innerHTML = `
      <div class="flex items-center text-yellow-800">
        <span class="mr-2">⏳</span>
        <span class="text-sm">Subject requirement: Matches play sequentially</span>
      </div>
    `;

    const matchesList = document.createElement('div');
    matchesList.className = 'space-y-3';

    if (this.matches.length === 0) {
      const noMatches = document.createElement('p');
      noMatches.className = 'text-gray-500';
      noMatches.textContent = 'No matches available yet.';
      matchesList.appendChild(noMatches);
    } else {
      const currentRoundMatches = this.matches.filter(match =>
        match.round === this.currentTournament!.currentRound
      );

      currentRoundMatches.forEach(match => {
        const matchCard = this.createMatchCard(match);
        matchesList.appendChild(matchCard);
      });

      if (currentRoundMatches.length === 0) {
        const noCurrentMatches = document.createElement('p');
        noCurrentMatches.className = 'text-gray-500';
        noCurrentMatches.textContent = 'No matches in current round.';
        matchesList.appendChild(noCurrentMatches);
      }
    }

    this.elementMatches.appendChild(matchesTitle);
    this.elementMatches.appendChild(sequentialNote);
    this.elementMatches.appendChild(matchesList);
  }

  private createMatchCard(match: TournamentMatch): HTMLElement {
    const matchCard = document.createElement('div');
    matchCard.className = 'border border-gray-300 rounded-lg p-4 bg-white shadow-sm';

    const matchInfo = document.createElement('div');
    matchInfo.className = 'flex justify-between items-center mb-2';

    const matchTitle = document.createElement('span');
    matchTitle.className = 'font-semibold';
    matchTitle.textContent = `Round ${match.round}`;

    const matchStatus = document.createElement('span');
    const statusClass = this.getMatchStatusClass(match.status);
    matchStatus.className = `px-2 py-1 rounded text-sm ${statusClass}`;
    matchStatus.textContent = match.status === 'playing' ? 'in_progress' : match.status;

    matchInfo.appendChild(matchTitle);
    matchInfo.appendChild(matchStatus);

    const players = document.createElement('div');
    players.className = 'text-center mb-3 font-medium';
    players.textContent = `${match.player1?.displayName || match.player1?.alias || 'TBD'} vs ${match.player2?.displayName || match.player2?.alias || 'TBD'}`;

    matchCard.appendChild(matchInfo);
    matchCard.appendChild(players);

    if (match.status === 'waiting' && match.player1 && match.player2) {
      const startButton = document.createElement('button');
      startButton.className = 'w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition duration-200';
      startButton.textContent = 'Start Match';
      startButton.addEventListener('click', async () => {
        await this.startMatch(match);
      });
      matchCard.appendChild(startButton);
    }

    if (match.status === 'playing' && match.gameId) {
      const joinButton = document.createElement('button');
      joinButton.className = 'w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition duration-200';
      joinButton.textContent = 'Join Game';
      joinButton.addEventListener('click', () => {
        (window as any).router.navigate(`/game/${match.gameId}`);
      });
      matchCard.appendChild(joinButton);
    }

    if (match.winner) {
      const winner = document.createElement('div');
      winner.className = 'text-center text-green-600 font-semibold mt-2';
      winner.textContent = `Winner: ${match.winner.displayName || match.winner.alias}`;
      matchCard.appendChild(winner);
    }

    return matchCard;
  }

  private getMatchStatusClass(status: string): string {
    switch (status) {
      case 'waiting':
        return 'bg-yellow-100 text-yellow-700';
      case 'playing':
      case 'in_progress':
        return 'bg-green-100 text-green-700';
      case 'finished':
      case 'completed':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-100 text-gray-500';
    }
  }

  private renderCurrentMatchSection(): void {
    this.elementCurrentMatch.innerHTML = '';

    const activeMatch = this.matches.find(match => match.status === 'active');

    if (!activeMatch || !activeMatch.player1 || !activeMatch.player2) {
      this.elementCurrentMatch.className = 'hidden';
      return;
    }

    this.elementCurrentMatch.className = 'p-4 border border-blue-500 rounded-lg bg-blue-50';

    const currentMatchTitle = document.createElement('h3');
    currentMatchTitle.className = 'text-xl font-semibold mb-3 text-blue-800';
    currentMatchTitle.textContent = 'Current Match';

    const currentMatchDetails = document.createElement('div');
    currentMatchDetails.className = 'text-center mb-4';

    const vsText = document.createElement('div');
    vsText.className = 'flex items-center justify-center text-2xl font-bold my-3';

    const player1 = document.createElement('span');
    player1.className = 'text-red-600';
    player1.textContent = activeMatch.player1.alias;

    const vs = document.createElement('span');
    vs.className = 'mx-3 text-gray-700';
    vs.textContent = 'VS';

    const player2 = document.createElement('span');
    player2.className = 'text-blue-600';
    player2.textContent = activeMatch.player2.alias;

    vsText.appendChild(player1);
    vsText.appendChild(vs);
    vsText.appendChild(player2);

    const controls = document.createElement('div');
    controls.className = 'bg-gray-100 p-3 rounded-md mb-3';

    const controlsTitle = document.createElement('h4');
    controlsTitle.className = 'font-medium mb-2';
    controlsTitle.textContent = 'Controls:';

    const controlsText = document.createElement('p');
    controlsText.className = 'text-gray-700';
    controlsText.textContent = 'Player 1 (Red): W (up), S (down) | Player 2 (Blue): Arrow Up, Arrow Down';

    controls.appendChild(controlsTitle);
    controls.appendChild(controlsText);

    currentMatchDetails.appendChild(vsText);

    this.elementCurrentMatch.appendChild(currentMatchTitle);
    this.elementCurrentMatch.appendChild(currentMatchDetails);
    this.elementCurrentMatch.appendChild(controls);
  }

  private async createTournament(name: string): Promise<void> {
    try {
      const tournament = await this.api.createTournament(name);
      console.log('Created tournament:', tournament);
      if (tournament) {
        this.currentTournament = tournament;
        this.players = [];
        this.matches = [];
        this.render();
      }
    } catch (error) {
      console.error('Error creating tournament:', error);
    }
  }

  private async registerPlayerForTournament(alias: string): Promise<void> {
    if (!this.currentTournament) return;

    const errorElement = document.getElementById('registration-error');

    try {
      if (errorElement) {
        errorElement.classList.add('hidden');
      }

      const player = await this.api.registerPlayerForTournament(this.currentTournament.id, alias);
      console.log('Registered player:', player);
      if (player && !this.players.find(p => p.id === player.id)) {
          this.players.push(player);
          this.render();
      }
    } catch (error) {
      console.error('Error registering player for tournament:', error);
      if (errorElement) {
        errorElement.textContent = error instanceof Error ? error.message : 'Failed to register player';
        errorElement.classList.remove('hidden');
      }
    }
  }

  private async removePlayerFromTournament(playerId: number): Promise<void> {
    if (!this.currentTournament) return;

    try {
      const success = await this.api.removePlayerFromTournament(this.currentTournament.id, playerId);
      if (success) {
        this.players = this.players.filter(player => player.id !== playerId);
        this.render();
      }
    } catch (error) {
      console.error('Error removing player from tournament:', error);
    }
  }

  private async startTournament(): Promise<void> {
    if (!this.currentTournament) return;

    if (!this.isValidTournamentSize(this.players.length)) {
      alert(`Invalid tournament size! Must be exactly ${this.validTournamentSizes.join(', ')} players. Current: ${this.players.length}`);
      return;
    }

    try {
      const success = await this.api.startTournament(this.currentTournament.id);
      if (success) {
        this.currentTournament.status = 'ongoing';
        await this.loadData();
        this.render();
      }
    } catch (error) {
      console.error('Error starting tournament:', error);
    }
  }

  private async startMatch(match: any): Promise<void> {
    if (!this.currentTournament || !match.player1 || !match.player2) return;

    try {
      const response = await this.api.createGameForMatch(this.currentTournament.id, match.id);
      if (response && response.game) {
        this.currentGame = response.game;
        await this.loadData();
        (window as any).router.navigate(`/game/${response.game.id}`);
      }
    } catch (error) {
      console.error('Error starting match:', error);

      if (error instanceof Error && error.message.includes('already in progress')) {
        await this.loadData();
      }
    }
  }

  public async updateMatchResult(player1Score: number, player2Score: number): Promise<void> {
    if (!this.currentTournament || !this.currentGame) return;

    const activeMatch = this.matches.find(match => match.status === 'active');
    if (!activeMatch || !activeMatch.player1 || !activeMatch.player2) return;

    try {
      let winnerId: number;
      if (player1Score > player2Score) {
        winnerId = activeMatch.player1.id;
      } else if (player2Score > player1Score) {
        winnerId = activeMatch.player2.id;
      } else {
        return;
      }


      await this.api.endGame(this.currentGame.id, winnerId);

      const success = await this.api.setMatchResult(this.currentTournament.id, activeMatch.id, winnerId);
      if (success) {
        await this.loadData();
        this.currentGame = null;
      }
    } catch (error) {
      console.error('Error updating match result:', error);
    }
  }
}
