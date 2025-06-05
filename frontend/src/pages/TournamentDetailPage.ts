import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { PongGame } from '../components/PongGame.js';
import { Api } from '../utils/api.js';

interface Player {
  id: number;
  alias: string;
  userId?: string;
}

interface Tournament {
  id: number;
  name: string;
  status: string;
  currentRound: number;
  winnerId?: number;
  createdAt: string;
  updatedAt: string;
  players?: Player[];
  matches?: TournamentMatch[];
  nextMatch?: TournamentNextMatch | null;
}

interface TournamentNextMatch {
  id: string;
  round: number;
  players: Player[];
  status: string;
  winnerId?: number;
  nextMatchId?: string;
}

interface TournamentMatch {
  id: string;
  round: number;
  playerIds: number[];
  players?: Player[];
  winnerId?: number;
  status: string;
  player1?: Player;
  player2?: Player;
  winner?: Player;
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

export class TournamentDetailPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private tournamentId: number;
  private tournament: Tournament | null = null;
  private players: Player[] = [];
  private userPlayers: Player[] = [];
  private matches: TournamentMatch[] = [];
  private announcement: any = null;
  private nextMatch: any = null;
  private currentRoundMatches: any[] = [];
  private currentGame: any = null;
  private activeGames: ActiveGame[] = [];
  private selectedMatchId: string | null = null;
  private pongGame: PongGame | null = null;
  private api: Api;

  private sidebar: HTMLElement;
  private matchesSection: HTMLElement;
  private gameContainer: HTMLElement;
  private activeGamesSection: HTMLElement;

  constructor(params?: Record<string, string>) {
    this.tournamentId = parseInt(params?.id || '0');
    this.api = new Api();

    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();

    this.sidebar = document.createElement('div');
    this.matchesSection = document.createElement('div');
    this.gameContainer = document.createElement('div');
    this.activeGamesSection = document.createElement('div');

    this.loadData();
  }

  private async loadData(): Promise<void> {
    try {
      console.log('Loading tournament data for ID:', this.tournamentId);

      const [tournament, userPlayers] = await Promise.all([
        this.api.getTournamentById(this.tournamentId),
        this.api.getUserPlayers()
      ]);

      if (!tournament) {
        console.error('Tournament not found');
        return;
      }

      this.tournament = tournament;
      this.userPlayers = userPlayers;

      if (tournament.status === 'ongoing') {
        try {
          this.announcement = await this.api.getTournamentAnnouncement(this.tournamentId);
        } catch (error) {
          console.log('No announcement available:', error);
          this.announcement = null;
        }

        this.nextMatch = tournament.nextMatch || null;

        // tournament.matches에서 현재 라운드 매치들을 직접 사용
        this.currentRoundMatches = tournament.matches ?
          tournament.matches.filter(match => match.round === tournament.currentRound) : [];
      } else {
        this.announcement = null;
        this.nextMatch = null;
        this.currentRoundMatches = [];
      }

      this.players = tournament.players || [];
      this.matches = tournament.matches || [];

      this.loadActiveGamesFromCurrentRound();

      // Automatic game creation for nextMatch if conditions are met
      if (this.tournament && this.tournament.nextMatch && this.tournament.status === 'ongoing') {
        const nextMatchId = this.tournament.nextMatch.id;
        const fullNextMatch = this.matches.find(m => m.id === nextMatchId);
        const noGamesCurrentlyInProgress = !this.activeGames.some(ag => ag.status === 'playing');

        if (fullNextMatch && (!fullNextMatch.game || !fullNextMatch.gameId) && noGamesCurrentlyInProgress) {
          console.log(`Automatically creating game for next match: ${nextMatchId}`);
          try {
            await this.api.createGameForTournamentMatch(this.tournamentId, nextMatchId);
            // After creating, reload data to reflect the new game
            // This will re-populate this.matches and this.activeGames correctly
            console.log('Reloading data after auto-creating game...');
            await this.loadData(); // Recursive call, be mindful if this causes issues
            return; // Exit current execution of loadData to avoid rendering with stale data
          } catch (error) {
            console.error(`Failed to automatically create game for match ${nextMatchId}:`, error);
            // Proceed with rendering what we have if auto-creation fails
          }
        }
      }

      console.log('Tournament data loaded:', {
        tournament: this.tournament,
        players: this.players,
        userPlayers: this.userPlayers,
        matches: this.matches,
        currentRoundMatches: this.currentRoundMatches,
        announcement: this.announcement,
        nextMatch: this.nextMatch
      });

      this.render();
    } catch (error) {
      console.error('Error loading tournament data:', error);
    }
  }

  private loadActiveGamesFromCurrentRound(): void {
    this.activeGames = []; // Reset active games

    if (Array.isArray(this.currentRoundMatches)) {
      this.currentRoundMatches.forEach(match => {
        // Consider matches that are 'in_progress' and have a game object
        if (match.status === 'in_progress' && match.game) {
          const p1 = match.players && match.players[0];
          const p2 = match.players && match.players[1];

          if (p1 && p2) { // Ensure players are defined for the match
            const gamePlayersState = match.game.state?.players;
            let player1Score = 0;
            let player2Score = 0;

            if (Array.isArray(gamePlayersState)) {
              const p1State = gamePlayersState.find(p => p.id === p1.id);
              const p2State = gamePlayersState.find(p => p.id === p2.id);
              player1Score = p1State?.score || 0;
              player2Score = p2State?.score || 0;
            }

            const activeGame: ActiveGame = {
              id: match.game.id,
              matchId: match.id,
              player1Name: p1.alias || 'Player 1',
              player2Name: p2.alias || 'Player 2',
              player1Score: player1Score,
              player2Score: player2Score,
              status: match.game.status || 'waiting', // Reflect the actual game status
              state: match.game.state,
            };
            this.activeGames.push(activeGame);
          }
        }
      });
    }
  }

  render(): HTMLElement {
    if (!this.tournament) {
      return this.element;
    }

    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow flex';

    this.renderSidebar();
    main.appendChild(this.sidebar);

    const rightContent = document.createElement('div');
    rightContent.className = 'flex-1 flex flex-col';

    this.renderMatchesSection();
    rightContent.appendChild(this.matchesSection);

    this.renderActiveGamesSection();
    rightContent.appendChild(this.activeGamesSection);

    this.renderGameContainer();
    rightContent.appendChild(this.gameContainer);

    main.appendChild(rightContent);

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
      window.history.pushState({}, '', '/tournaments');
      window.dispatchEvent(new PopStateEvent('popstate'));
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

    const tournamentPlayersSection = document.createElement('div');
    tournamentPlayersSection.className = 'mb-6';

    const tournamentPlayersTitle = document.createElement('h3');
    tournamentPlayersTitle.className = 'text-lg font-semibold mb-3';
    tournamentPlayersTitle.textContent = `Tournament Players (${this.players.length})`;

    const tournamentPlayersList = this.renderTournamentPlayersList();
    tournamentPlayersSection.appendChild(tournamentPlayersTitle);
    tournamentPlayersSection.appendChild(tournamentPlayersList);

    if (this.tournament!.status === 'registration' && this.players.length >= 2) {
      const startButton = document.createElement('button');
      startButton.className = 'w-full mt-4 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-md transition duration-200';
      startButton.textContent = 'Start Tournament';
      startButton.addEventListener('click', async () => {
        await this.startTournament();
      });
      tournamentPlayersList.appendChild(startButton);
    }

    const token = localStorage.getItem('token');
    if (this.tournament!.status === 'registration' && token) {
      const myPlayersSection = document.createElement('div');
      myPlayersSection.className = 'mb-6';

      const myPlayersTitle = document.createElement('h3');
      myPlayersTitle.className = 'text-lg font-semibold mb-3';
      myPlayersTitle.textContent = 'My Players';

      const myPlayersList = this.renderMyPlayersList();
      myPlayersSection.appendChild(myPlayersTitle);
      myPlayersSection.appendChild(myPlayersList);

      const createPlayerSection = document.createElement('div');
      createPlayerSection.className = 'mb-6';

      const quickAddForm = document.createElement('div');
      quickAddForm.className = 'p-3 bg-white rounded-lg border';

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.placeholder = 'Enter player name';
      nameInput.className = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm mb-2';
      nameInput.maxLength = 20;

      const createButton = document.createElement('button');
      createButton.className = 'w-full bg-green-600 hover:bg-green-700 text-white text-sm py-2 px-3 rounded-md transition-colors';
      createButton.textContent = 'Create';
      createButton.addEventListener('click', () => {
        const playerName = nameInput.value.trim();
        if (playerName) {
          this.createPlayer(playerName);
        }
      });

      nameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          const playerName = nameInput.value.trim();
          if (playerName) {
            this.createPlayer(playerName);
          }
        }
      });

      quickAddForm.appendChild(nameInput);
      quickAddForm.appendChild(createButton);
      createPlayerSection.appendChild(quickAddForm);

      this.sidebar.appendChild(backButton);
      this.sidebar.appendChild(tournamentInfo);
      this.sidebar.appendChild(tournamentPlayersSection);
      this.sidebar.appendChild(myPlayersSection);
      this.sidebar.appendChild(createPlayerSection);
    } else {
      this.sidebar.appendChild(backButton);
      this.sidebar.appendChild(tournamentInfo);
      this.sidebar.appendChild(tournamentPlayersSection);
    }
  }

  private renderTournamentPlayersList(): HTMLElement {
    const playerList = document.createElement('div');
    playerList.className = 'space-y-3';

    if (this.players.length === 0) {
      const emptyMessage = document.createElement('div');
      emptyMessage.className = 'text-center py-8 text-gray-500';
      emptyMessage.innerHTML = `
        <p class="mb-2">No players in this tournament</p>
        <p class="text-sm">Add players to get started</p>
      `;
      playerList.appendChild(emptyMessage);
    } else {
      const playersGrid = document.createElement('div');
      playersGrid.className = 'grid grid-cols-1 gap-3';

      this.players.forEach(player => {
        const playerCard = this.renderTournamentPlayerCard(player);
        playersGrid.appendChild(playerCard);
      });

      playerList.appendChild(playersGrid);
    }

    return playerList;
  }

  private renderMyPlayersList(): HTMLElement {
    const myPlayersList = document.createElement('div');
    myPlayersList.className = 'space-y-3';

    const availablePlayers = this.userPlayers.filter(userPlayer =>
      !this.players.find(tournamentPlayer => tournamentPlayer.id === userPlayer.id)
    );

    if (availablePlayers.length === 0) {
      const emptyMessage = document.createElement('div');
      emptyMessage.className = 'text-center py-6 text-gray-500';
      emptyMessage.innerHTML = `
        <p class="mb-2">No available players</p>
        <p class="text-sm">All your players are already in this tournament</p>
      `;
      myPlayersList.appendChild(emptyMessage);
    } else {
      const playersGrid = document.createElement('div');
      playersGrid.className = 'grid grid-cols-1 gap-3';

      availablePlayers.forEach(player => {
        const playerCard = this.renderMyPlayerCard(player);
        playersGrid.appendChild(playerCard);
      });

      myPlayersList.appendChild(playersGrid);
    }

    return myPlayersList;
  }

  private renderTournamentPlayerCard(player: Player): HTMLElement {
    const playerCard = document.createElement('div');
    playerCard.className = 'bg-white rounded-lg p-3 border border-gray-200';

    const playerCardContent = document.createElement('div');
    playerCardContent.className = 'flex items-center justify-between';

    const playerInfo = document.createElement('div');
    playerInfo.className = 'flex items-center space-x-3';

    const playerAvatar = document.createElement('div');
    playerAvatar.className = 'w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center';

    const playerInitial = document.createElement('span');
    playerInitial.className = 'text-blue-600 font-bold text-sm';
    playerInitial.textContent = (player.alias || 'U').charAt(0).toUpperCase();

    playerAvatar.appendChild(playerInitial);

    const playerDetails = document.createElement('div');

    const playerName = document.createElement('h4');
    playerName.className = 'font-semibold text-gray-800 text-sm';
    playerName.textContent = player.alias || 'Unknown';

    const playerId = document.createElement('p');
    playerId.className = 'text-xs text-gray-500';
    playerId.textContent = `ID: ${player.id}`;

    playerDetails.appendChild(playerName);
    playerDetails.appendChild(playerId);

    playerInfo.appendChild(playerAvatar);
    playerInfo.appendChild(playerDetails);

    const playerActions = document.createElement('div');
    playerActions.className = 'flex gap-1';

    if (this.tournament!.status === 'registration') {
      const removeButton = document.createElement('button');
      removeButton.className = 'text-red-600 hover:text-red-800 p-1 text-sm';
      removeButton.innerHTML = '🗑️';
      removeButton.title = 'Remove Player';
      removeButton.addEventListener('click', async () => {
        await this.handleRemovePlayer(player);
      });

      playerActions.appendChild(removeButton);
    }

    playerCardContent.appendChild(playerInfo);
    playerCardContent.appendChild(playerActions);
    playerCard.appendChild(playerCardContent);

    return playerCard;
  }

  private renderMyPlayerCard(player: Player): HTMLElement {
    const playerCard = document.createElement('div');
    playerCard.className = 'bg-blue-50 rounded-lg p-3 border border-blue-200';

    const playerCardContent = document.createElement('div');
    playerCardContent.className = 'flex items-center justify-between';

    const playerInfo = document.createElement('div');
    playerInfo.className = 'flex items-center space-x-3';

    const playerAvatar = document.createElement('div');
    playerAvatar.className = 'w-8 h-8 bg-green-100 rounded-full flex items-center justify-center';

    const playerInitial = document.createElement('span');
    playerInitial.className = 'text-green-600 font-bold text-sm';
    playerInitial.textContent = (player.alias || 'U').charAt(0).toUpperCase();

    playerAvatar.appendChild(playerInitial);

    const playerDetails = document.createElement('div');

    const playerName = document.createElement('h4');
    playerName.className = 'font-semibold text-gray-800 text-sm';
    playerName.textContent = player.alias || 'Unknown';

    const playerId = document.createElement('p');
    playerId.className = 'text-xs text-gray-500';
    playerId.textContent = `ID: ${player.id}`;

    playerDetails.appendChild(playerName);
    playerDetails.appendChild(playerId);

    playerInfo.appendChild(playerAvatar);
    playerInfo.appendChild(playerDetails);

    const addButton = document.createElement('button');
    addButton.className = 'bg-blue-600 hover:bg-blue-700 text-white text-xs py-1 px-2 rounded transition-colors';
    addButton.textContent = 'Add';
    addButton.title = 'Add to Tournament';
    addButton.addEventListener('click', async () => {
      await this.addPlayerToTournament(player.id);
    });

    playerCardContent.appendChild(playerInfo);
    playerCardContent.appendChild(addButton);
    playerCard.appendChild(playerCardContent);

    return playerCard;
  }

  private async addPlayerToTournament(playerId: number): Promise<void> {
    try {
      console.log('TournamentDetailPage: Adding player to tournament:', {
        tournamentId: this.tournamentId,
        playerId
      });

      const success = await this.api.addPlayerToTournament(this.tournamentId, playerId);

      if (success) {
        console.log('TournamentDetailPage: Player added successfully');
        await this.loadData();
      } else {
        console.error('TournamentDetailPage: Failed to add player - API returned false');
        alert('Failed to add player to tournament');
      }
    } catch (error) {
      console.error('TournamentDetailPage: Error adding player:', error);
      alert('Error adding player to tournament. Check console for details.');
    }
  }

  private async handleRemovePlayer(player: Player): Promise<void> {
    if (!confirm(`Remove ${player.alias} from this tournament?`)) {
      return;
    }

    try {
      console.log('TournamentDetailPage: Removing player from tournament:', {
        tournamentId: this.tournamentId,
        playerId: player.id
      });

      const success = await this.api.removePlayerFromTournament(this.tournamentId, player.id);

      if (success) {
        console.log('TournamentDetailPage: Player removed successfully');
        await this.loadData();
      } else {
        console.error('TournamentDetailPage: Failed to remove player');
        alert('Failed to remove player from tournament');
      }
    } catch (error) {
      console.error('TournamentDetailPage: Error removing player:', error);
      alert('Error removing player from tournament');
    }
  }

  private renderMatchesSection(): void {
    this.matchesSection.innerHTML = '';
    this.matchesSection.className = 'bg-white border-b border-gray-200 p-4';

    const title = document.createElement('h2');
    title.className = 'text-xl font-bold mb-3';
    title.textContent = 'Tournament Matches';
    this.matchesSection.appendChild(title);

    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'flex overflow-x-auto space-x-4 pb-4';

    if (!this.matches || this.matches.length === 0) {
      const emptyMessage = document.createElement('p');
      emptyMessage.className = 'text-gray-500';
      emptyMessage.textContent = 'Matches will appear here once the tournament starts.';
      this.matchesSection.appendChild(emptyMessage);
      return;
    }

    const sortedMatches = [...this.matches].sort((a, b) => a.round - b.round);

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

    const player1 = match.players?.[0];
    const player2 = match.players?.[1];
    const player1Name = player1 ? player1.alias : 'TBD';
    const player2Name = player2 ? player2.alias : 'TBD';

    const playersDiv = document.createElement('div');
    playersDiv.className = 'font-semibold text-gray-800 text-sm my-2';

    const p1Span = document.createElement('span');
    p1Span.textContent = player1Name;
    const vsSpan = document.createElement('span');
    vsSpan.textContent = ' vs ';
    vsSpan.className = 'font-normal text-gray-500';
    const p2Span = document.createElement('span');
    p2Span.textContent = player2Name;

    playersDiv.appendChild(p1Span);
    playersDiv.appendChild(vsSpan);
    playersDiv.appendChild(p2Span);
    card.appendChild(playersDiv);

    // Score and Winner logic
    if ((match.status === 'finished' || match.status === 'completed') && player1 && player2) {
        if (match.game?.state?.players) {
            const scoreP1 = match.game.state.players.find((p: any) => p.id === player1.id)?.score ?? 'X';
            const scoreP2 = match.game.state.players.find((p: any) => p.id === player2.id)?.score ?? 'X';
            const scoreDiv = document.createElement('div');
            scoreDiv.className = 'text-center text-lg font-mono my-2';
            scoreDiv.textContent = `${scoreP1} - ${scoreP2}`;
            card.appendChild(scoreDiv);
        }

        if (match.winnerId) {
            const winnerSpan = document.createElement('span');
            winnerSpan.className = 'text-lg ml-2';
            winnerSpan.textContent = '🏆'; // Trophy emoji for winner

            if (match.winnerId === player1.id) {
                p1Span.className = 'font-bold text-green-600';
                p1Span.appendChild(winnerSpan);
            } else if (match.winnerId === player2.id) {
                p2Span.className = 'font-bold text-green-600';
                p2Span.appendChild(winnerSpan);
            }
        }
    }

    const statusBadge = document.createElement('div');
    statusBadge.className = 'text-xs text-center px-2 py-0.5 rounded-full mt-2 inline-block';
    statusBadge.textContent = match.status.replace('_', ' ');

    switch (match.status) {
      case 'pending':
        statusBadge.className += ' bg-gray-200 text-gray-700';
        break;
      case 'ready':
        statusBadge.className += ' bg-blue-100 text-blue-800';
        break;
      case 'in_progress':
        statusBadge.className += ' bg-yellow-100 text-yellow-800';
        break;
      case 'finished':
        statusBadge.className += ' bg-green-100 text-green-800';
        break;
      default:
        statusBadge.className += ' bg-gray-100 text-gray-800';
    }

    card.appendChild(statusBadge);

    return card;
  }

  private createNextMatchCard(match: any): HTMLElement {
    const card = document.createElement('div');
    card.className = 'p-3 rounded-lg border-2 border-blue-500 bg-blue-50 transition-all duration-200';

    const round = document.createElement('div');
    round.className = 'text-blue-600 text-xs font-medium mb-2';
    round.textContent = `Round ${match.round || 1}`;

    const player1 = match.players && match.players[0];
    const player2 = match.players && match.players[1];

    const player1Name = player1 ? player1.alias : 'TBD';
    const player2Name = player2 ? player2.alias : 'TBD';

    const players = document.createElement('div');
    players.className = 'font-semibold text-center mb-3';
    players.textContent = `${player1Name} vs ${player2Name}`;

    const status = document.createElement('div');
    status.className = 'text-xs text-center px-2 py-1 rounded mb-3';

    const hasGame = match.gameId || this.currentRoundMatches.some(m => m.id === match.id && m.gameId);

    if (match.status === 'ready' && !hasGame) {
      status.className += ' bg-green-100 text-green-700';
      status.textContent = 'Ready to Start';

      const startButton = document.createElement('button');
      startButton.className = 'w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition duration-200';
      startButton.textContent = 'Start Game';

      const gameInProgress = this.activeGames.some(ag => ag.status === 'playing');

      if (gameInProgress) {
        startButton.disabled = true;
        startButton.className = 'w-full bg-gray-400 text-gray-700 font-bold py-2 px-4 rounded cursor-not-allowed';
        const disabledMessage = document.createElement('p');
        disabledMessage.className = 'text-xs text-red-600 text-center mt-1';
        disabledMessage.textContent = 'Please finish the current game in progress.';
        card.appendChild(round);
        card.appendChild(players);
        card.appendChild(status);
        card.appendChild(startButton);
        card.appendChild(disabledMessage);
      } else {
        startButton.addEventListener('click', () => this.startNextMatch(match));
        card.appendChild(round);
        card.appendChild(players);
        card.appendChild(status);
        card.appendChild(startButton);
      }
    } else if (hasGame) {
      status.className += ' bg-blue-100 text-blue-700';
      status.textContent = 'Game already created';

      const gameMessage = document.createElement('div');
      gameMessage.className = 'w-full bg-blue-100 text-blue-800 text-center py-2 px-4 rounded text-sm';
      gameMessage.textContent = 'Game already created';

      card.appendChild(round);
      card.appendChild(players);
      card.appendChild(status);
    } else {
      status.className += ' bg-yellow-100 text-yellow-700';
      status.textContent = match.status || 'waiting';

      card.appendChild(round);
      card.appendChild(players);
      card.appendChild(status);
    }

    return card;
  }

  private getPlayerName(playerId: number): string {
    if (!playerId) {
      return 'TBD';
    }

    let player = this.userPlayers.find(p => p.id === playerId);
    if (player) {
      return player.alias || `Player ${player.id}`;
    }

    player = this.players.find(p => p.id === playerId);
    if (player) {
      return player.alias || `Player ${player.id}`;
    }

    return `Player ${playerId}`;
  }

  private createCurrentRoundMatchCard(match: any): HTMLElement {
    const card = document.createElement('div');
    card.className = 'bg-gray-50 border border-gray-200 rounded-lg p-4 mb-3 shadow-sm';

    const title = document.createElement('h5');
    title.className = 'text-sm font-semibold text-gray-700 mb-1';
    const player1Name = match.players && match.players[0] ? match.players[0].alias : 'Waiting...';
    const player2Name = match.players && match.players[1] ? match.players[1].alias : 'Waiting...';
    title.textContent = `${player1Name} vs ${player2Name}`;
    card.appendChild(title);

    const roundInfo = document.createElement('p');
    roundInfo.className = 'text-xs text-gray-500 mb-2';
    roundInfo.textContent = `Round ${match.round}`;
    card.appendChild(roundInfo);

    if (match.status === 'in_progress' && match.game && match.game.state && match.game.state.players && match.players && match.players[0] && match.players[1]) {
        const gamePlayersState = match.game.state.players;
        const p1Id = match.players[0].id;
        const p2Id = match.players[1].id;

        let player1Score = 0;
        let player2Score = 0;

        if (Array.isArray(gamePlayersState)) {
            const p1State = gamePlayersState.find((p: any) => p.id === p1Id);
            const p2State = gamePlayersState.find((p: any) => p.id === p2Id);
            player1Score = p1State?.score || 0;
            player2Score = p2State?.score || 0;
        }

        const scoreDisplay = document.createElement('p');
        scoreDisplay.className = 'text-md font-bold text-center text-gray-800 my-1';
        scoreDisplay.textContent = `${player1Score} - ${player2Score}`;
        card.appendChild(scoreDisplay);

        const statusBadge = document.createElement('span');
        statusBadge.className = `px-2 py-0.5 rounded-full text-xs font-medium ${this.getStatusBadgeClass(match.status)} mr-2`;
        statusBadge.textContent = this.getStatusText(match.status);
        card.appendChild(statusBadge);

        const joinButton = document.createElement('button');
        joinButton.className = 'mt-2 w-full bg-yellow-500 hover:bg-yellow-600 text-white text-xs font-semibold py-1 px-2 rounded-md transition duration-150 ease-in-out';
        joinButton.textContent = 'Spectate / Rejoin';
        joinButton.addEventListener('click', async () => {
          if (match.game && match.game.id) {
            const activeGame = this.activeGames.find(ag => ag.id === match.game.id);
            if (activeGame) {
              this.currentGame = activeGame;
              this.selectedMatchId = match.id;
              this.renderGameContainer();
              await this.startGameAndPlay(activeGame);
            } else {
                // Fallback to construct game if not in activeGames
                const p1 = match.players && match.players[0];
                const p2 = match.players && match.players[1];
                let p1Score = 0;
                let p2Score = 0;
                if (match.game.state && match.game.state.players) {
                    const p1State = match.game.state.players.find((p:any) => p.id === p1?.id);
                    const p2State = match.game.state.players.find((p:any) => p.id === p2?.id);
                    p1Score = p1State?.score || 0;
                    p2Score = p2State?.score || 0;
                }
                const constructedGame: ActiveGame = {
                    id: match.game.id,
                    matchId: match.id,
                    player1Name: p1?.alias || 'Player 1',
                    player2Name: p2?.alias || 'Player 2',
                    player1Score: p1Score,
                    player2Score: p2Score,
                    status: match.game.status || 'playing',
                    state: match.game.state
                };
                this.currentGame = constructedGame;
                this.selectedMatchId = match.id;
                this.renderGameContainer();
                await this.startGameAndPlay(constructedGame);
            }
          } else {
            alert('Game ID is missing for this match.');
          }
        });
        card.appendChild(joinButton);

    } else if (match.status === 'ready' && match.players && match.players.length === 2) {
      const statusBadge = document.createElement('span');
      statusBadge.className = `px-2 py-0.5 rounded-full text-xs font-medium ${this.getStatusBadgeClass(match.status)} mr-2`;
      statusBadge.textContent = this.getStatusText(match.status);

      card.appendChild(statusBadge);
    }

    return card;
  }

  private createInProgressMatchCard(match: any): HTMLElement {
    const card = document.createElement('div');
    card.className = 'bg-yellow-50 border border-yellow-300 rounded-lg p-4 mb-4';

    const title = document.createElement('h4');
    title.className = 'text-md font-semibold text-yellow-700 mb-2';
    const player1Name = match.players && match.players[0] ? match.players[0].alias : 'Player 1';
    const player2Name = match.players && match.players[1] ? match.players[1].alias : 'Player 2';
    title.textContent = `${player1Name} vs ${player2Name} (Round ${match.round}) - In Progress`;
    card.appendChild(title);

    // Display scores if game state is available
    if (match.game && match.game.state && match.game.state.players && match.players && match.players[0] && match.players[1]) {
      const gamePlayersState = match.game.state.players;
      const p1Id = match.players[0].id;
      const p2Id = match.players[1].id;

      let player1Score = 0;
      let player2Score = 0;

      if (Array.isArray(gamePlayersState)) {
        const p1State = gamePlayersState.find((p: any) => p.id === p1Id);
        const p2State = gamePlayersState.find((p: any) => p.id === p2Id);
        player1Score = p1State?.score || 0;
        player2Score = p2State?.score || 0;
      }

      const scoreDisplay = document.createElement('p');
      scoreDisplay.className = 'text-lg font-bold text-center text-yellow-800 my-2';
      scoreDisplay.textContent = `${player1Score} - ${player2Score}`;
      card.appendChild(scoreDisplay);
    }

    const statusText = document.createElement('p');
    statusText.className = 'text-sm text-yellow-600 mb-3';
    statusText.textContent = 'This match is currently being played.';
    card.appendChild(statusText);

    const joinButton = document.createElement('button');
    joinButton.className = 'w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-2 px-4 rounded-lg transition duration-150 ease-in-out';
    joinButton.textContent = 'Spectate / Rejoin Game';
    joinButton.addEventListener('click', async () => {
      if (match.game && match.game.id) {
        const activeGame = this.activeGames.find(ag => ag.id === match.game.id);
        if (activeGame) {
          this.currentGame = activeGame;
          this.selectedMatchId = match.id;
          this.renderGameContainer();
          await this.startGameAndPlay(activeGame);
        } else {
          // If not in activeGames list for some reason, try to construct it
          const p1 = match.players && match.players[0];
          const p2 = match.players && match.players[1];
          let p1Score = 0;
          let p2Score = 0;
          if (match.game.state && match.game.state.players) {
            const p1State = match.game.state.players.find((p:any) => p.id === p1?.id);
            const p2State = match.game.state.players.find((p:any) => p.id === p2?.id);
            p1Score = p1State?.score || 0;
            p2Score = p2State?.score || 0;
          }
          const constructedGame: ActiveGame = {
            id: match.game.id,
            matchId: match.id,
            player1Name: p1?.alias || 'Player 1',
            player2Name: p2?.alias || 'Player 2',
            player1Score: p1Score,
            player2Score: p2Score,
            status: match.game.status || 'playing',
            state: match.game.state
          };
          this.currentGame = constructedGame;
          this.selectedMatchId = match.id;
          this.renderGameContainer();
          await this.startGameAndPlay(constructedGame);
        }
      } else {
        alert('Game ID is missing for this match.');
      }
    });
    card.appendChild(joinButton);

    return card;
  }

  private createWaitingGameCard(match: any): HTMLElement {
    const card = document.createElement('div');
    card.className = 'p-2 rounded border text-xs transition-all duration-200 border-purple-300 bg-purple-50';

    const round = document.createElement('div');
    round.className = 'text-purple-600 text-xs font-medium mb-1';
    round.textContent = `R${match.round || this.tournament?.currentRound || 1}`;

    const player1 = match.players && match.players[0];
    const player2 = match.players && match.players[1];

    const player1Name = player1 ? player1.alias : 'Player 1';
    const player2Name = player2 ? player2.alias : 'Player 2';

    const players = document.createElement('div');
    players.className = 'font-medium text-center mb-1';
    players.textContent = `${player1Name} vs ${player2Name}`;

    const status = document.createElement('div');
    status.className = 'text-xs text-center px-2 py-1 rounded bg-purple-100 text-purple-700';
    status.textContent = 'Game Waiting';

    const startButton = document.createElement('button');
    startButton.className = 'w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-1 px-2 rounded text-xs mt-1 transition duration-200';
    startButton.textContent = 'Start Game';
    startButton.addEventListener('click', async () => {
      if (match.game?.id) {
        try {
          await this.api.startGame(match.game.id);
          this.loadData();
        } catch (error) {
          console.error('Failed to start game:', error);
        }
      }
    });

    card.appendChild(round);
    card.appendChild(players);
    card.appendChild(status);
    card.appendChild(startButton);

    return card;
  }

  private createCompactMatchCard(match: any, type: 'all' | 'current' | 'next'): HTMLElement {
    const card = document.createElement('div');
    const isSelectable = type === 'all' && match.status === 'playing';

    let cardClass = 'p-2 rounded border text-xs transition-all duration-200 ';

    if (isSelectable) {
      cardClass += 'cursor-pointer hover:shadow-md ';
      if (this.selectedMatchId === match.id) {
        cardClass += 'border-blue-500 bg-blue-50 ';
      } else {
        cardClass += 'border-gray-300 hover:border-blue-400 ';
      }
    } else {
      cardClass += 'cursor-default border-gray-200 ';
    }

    card.className = cardClass;

    const round = document.createElement('div');
    round.className = 'text-gray-500 text-xs font-medium mb-1';
    round.textContent = match.round || 'R1';

    const players = document.createElement('div');
    players.className = 'font-medium text-center mb-1';
    players.textContent = `${match.player1?.displayName || 'TBD'} vs ${match.player2?.displayName || 'TBD'}`;

    const status = document.createElement('div');
    status.className = `text-xs text-center px-2 py-1 rounded `;

    switch (match.status) {
      case 'waiting':
        status.className += 'bg-yellow-100 text-yellow-700';
        status.textContent = 'waiting';
        break;
      case 'playing':
        status.className += 'bg-green-100 text-green-700';
        status.textContent = 'in_progress';
        break;
      case 'finished':
        status.className += 'bg-gray-100 text-gray-700';
        status.textContent = 'finished';
        break;
      default:
        status.className += 'bg-gray-100 text-gray-500';
        status.textContent = match.status || 'pending';
    }

    card.appendChild(round);
    card.appendChild(players);
    card.appendChild(status);

    if (isSelectable) {
      card.addEventListener('click', () => {
        this.selectedMatchId = this.selectedMatchId === match.id ? null : match.id;
        this.renderMatchesSection();
        this.renderActiveGamesSection();
      });
    }

    return card;
  }

  private renderGameContainer(): void {
    this.gameContainer.innerHTML = '';
    this.gameContainer.className = 'bg-white p-4 flex-1 min-h-0';

    if (!this.currentGame) {
      return;
    }

    const gameHeader = document.createElement('div');
    gameHeader.className = 'flex justify-between items-center mb-4 p-3 bg-gray-50 rounded-lg';

    const gameInfo = document.createElement('div');
    gameInfo.className = 'font-semibold';
    gameInfo.textContent = `${this.currentGame.player1Name} vs ${this.currentGame.player2Name}`;

    const gameScore = document.createElement('div');
    gameScore.className = 'text-lg font-mono';
    gameScore.textContent = `${this.currentGame.player1Score} - ${this.currentGame.player2Score}`;

    gameHeader.appendChild(gameInfo);
    gameHeader.appendChild(gameScore);
    this.gameContainer.appendChild(gameHeader);

    const gameArea = document.createElement('div');
    gameArea.className = 'flex-1 bg-black rounded-lg mb-4';
    gameArea.style.minHeight = '400px';
    gameArea.id = `pong-game-${this.currentGame.id}`;
    this.gameContainer.appendChild(gameArea);

    this.startPongGame();

    const controlButtons = document.createElement('div');
    controlButtons.className = 'flex gap-3 justify-center';

    const resetButton = document.createElement('button');
    resetButton.className = 'bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-2 px-4 rounded transition duration-200';
    resetButton.textContent = 'Reset Game';
    resetButton.addEventListener('click', () => this.resetCurrentGame());

    const endButton = document.createElement('button');
    if (this.currentGame.status === 'playing') {
      endButton.className = 'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded transition duration-200';
      endButton.textContent = 'End Game';
      endButton.addEventListener('click', () => this.endCurrentGame());
    } else {
      endButton.className = 'bg-gray-400 text-gray-700 font-bold py-2 px-4 rounded cursor-not-allowed';
      endButton.textContent = 'Cannot End Game';
      endButton.disabled = true;
    }

    controlButtons.appendChild(resetButton);
    controlButtons.appendChild(endButton);
    this.gameContainer.appendChild(controlButtons);
  }

  private async createPlayer(alias: string): Promise<void> {
    try {
      console.log('TournamentDetailPage: Creating player with alias:', alias);

      const player = await this.api.createPlayer(alias);
      if (!player) {
        console.error('TournamentDetailPage: Failed to create player');
        return;
      }

      console.log('TournamentDetailPage: Player created successfully:', player);

      await this.loadData();

      const nameInput = document.querySelector('input[placeholder="Enter player name"]') as HTMLInputElement;
      if (nameInput) {
        nameInput.value = '';
      }
    } catch (error) {
      console.error('TournamentDetailPage: Error creating player:', error);
    }
  }

  private async startTournament(): Promise<void> {
    try {
      const success = await this.api.startTournament(this.tournamentId);
      if (success) {
        await this.loadData();
      }
    } catch (error) {
      console.error('Error starting tournament:', error);
    }
  }

  private async startNextMatch(match: any): Promise<void> {
    try {
      const response = await this.api.createGameForTournamentMatch(this.tournamentId!, match.id);

      if (!response) {
        throw new Error('Failed to create game - invalid response');
      }

      const gameId = response.gameId;
      if (!gameId) {
        throw new Error('Failed to get game ID from response');
      }

      const player1Name = (match.players && match.players[0]?.alias) ||
                         (this.players.find(p => p.id === match.players?.[0]?.id)?.alias) ||
                         'Player 1';

      const player2Name = (match.players && match.players[1]?.alias) ||
                         (this.players.find(p => p.id === match.players?.[1]?.id)?.alias) ||
                         'Player 2';

      const game: ActiveGame = {
        id: gameId,
        matchId: match.id,
        player1Name: player1Name,
        player2Name: player2Name,
        player1Score: 0,
        player2Score: 0,
        status: 'waiting'
      };

      this.activeGames.push(game);
      this.currentGame = game;

      await this.loadData();
      this.renderActiveGamesSection();
      this.renderGameContainer();

      console.log('Game created successfully:', game);

    } catch (error) {
      console.error('Failed to start next match:', error);
      alert(`Failed to start match: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async startMatchFromCard(match: any): Promise<void> {
    try {
      const response = await this.api.createGameForTournamentMatch(this.tournamentId!, match.id);
      if (!response.success) {
        throw new Error(response.error || 'Failed to create game');
      }

      const game: ActiveGame = {
        id: response.data.id,
        matchId: match.id,
        player1Name: match.player1?.displayName || 'Player 1',
        player2Name: match.player2?.displayName || 'Player 2',
        player1Score: 0,
        player2Score: 0,
        status: 'waiting'
      };

      this.activeGames.push(game);
      this.currentGame = game;

      this.renderActiveGamesSection();
      this.renderGameContainer();

    } catch (error) {
      console.error('Failed to start match:', error);
      alert(`Failed to start match: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'registration':
        return 'bg-yellow-100 text-yellow-800';
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  private getStatusText(status: string): string {
    switch (status) {
      case 'registration':
        return 'Registration';
      case 'active':
        return 'Active';
      case 'completed':
        return 'Completed';
      default:
        return status;
    }
  }

  destroy(): void {
    if (this.pongGame) {
      this.pongGame.destroy();
    }
  }

  private async startGameAndPlay(game: ActiveGame): Promise<void> {
    try {
      // API로 게임을 playing 상태로 전환
      const success = await this.api.startGame(game.id);
      if (!success) {
        throw new Error('Failed to start game');
      }

      // 게임 상태를 로컬에서도 업데이트
      const gameIndex = this.activeGames.findIndex(g => g.id === game.id);
      if (gameIndex !== -1) {
        this.activeGames[gameIndex].status = 'playing';
      }

      // 현재 게임으로 설정하고 렌더링
      this.currentGame = game;
      this.renderActiveGamesSection(); // Active Games 섹션 다시 렌더링 (상태 변경 반영)
      this.renderGameContainer();
      this.gameContainer.scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
      console.error('Failed to start game:', error);
      alert('Failed to start game. Please try again.');
    }
  }

  private async updateGameState(gameState: any): Promise<void> {
    if (!this.currentGame?.id) return;

    try {
      // 로컬 상태도 업데이트 (점수 포함)
      if (gameState.players) {
        gameState.players.forEach((player: any) => {
          if (player.id === this.currentGame.player1Id) {
            this.currentGame.player1Score = player.score;
          } else if (player.id === this.currentGame.player2Id) {
            this.currentGame.player2Score = player.score;
          }
        });
      }

      // 백엔드 상태 업데이트
      await this.api.updateGameState(this.currentGame.id, gameState);
    } catch (error) {
      console.error('Failed to update game state:', error);
    }
  }

  private async endGame(winnerId: number): Promise<void> {
    if (!this.currentGame?.id) return;

    try {
      await this.api.endGame(this.currentGame.id, winnerId);
    } catch (error) {
      console.error('Failed to end game:', error);
    }
  }

  private async recordMatchResult(player1Score: number, player2Score: number): Promise<void> {
    if (!this.currentGame || !this.currentGame.matchId) {
      console.error('Current game or matchId is missing in recordMatchResult');
      return;
    }

    if (!this.pongGame) {
      console.error('PongGame instance is not available in recordMatchResult.');
      alert('Error: Could not determine game player IDs to record match result.');
      return;
    }

    const gameInstancePlayer1Id = this.pongGame.getPlayer1Id();
    const gameInstancePlayer2Id = this.pongGame.getPlayer2Id();

    if (gameInstancePlayer1Id === undefined || gameInstancePlayer2Id === undefined) {
      console.error('Player IDs are not available from PongGame instance in recordMatchResult.');
      alert('Error: Could not retrieve player IDs from game to record match result.');
      return;
    }

    try {
      const match = this.matches.find(m => m.id === this.currentGame.matchId);
      if (!match) {
        throw new Error(`Match with ID ${this.currentGame.matchId} not found in available matches.`);
      }

      const winnerId = player1Score > player2Score ? gameInstancePlayer1Id : gameInstancePlayer2Id;

      console.log('Recording match result:', {
        tournamentId: this.tournamentId,
        matchId: this.currentGame.matchId,
        winnerId,
        scores: { player1Score, player2Score },
        gameInstanceP1Id: gameInstancePlayer1Id,
        gameInstanceP2Id: gameInstancePlayer2Id
      });

      const response = await fetch(`${this.api['baseUrl']}/tournaments/${this.tournamentId}/matches/${this.currentGame.matchId}/result`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ winnerId })
      });

      if (!response.ok) {
        throw new Error(`Failed to record match result: ${response.status}`);
      }

      console.log('Match result recorded successfully');

      const gameIndex = this.activeGames.findIndex(g => g.id === this.currentGame.id);
      if (gameIndex !== -1) {
        this.activeGames[gameIndex].status = 'finished';
        this.activeGames[gameIndex].winner = winnerId;
      }

      const matchIndex = this.matches.findIndex(m => m.id === this.currentGame.matchId);
      if (matchIndex !== -1) {
        this.matches[matchIndex].winnerId = winnerId;
        this.matches[matchIndex].status = 'finished';
      }

      const winnerName = player1Score > player2Score ? this.currentGame.player1Name : this.currentGame.player2Name;

      this.currentGame = null;
      if (this.pongGame) {
        this.pongGame.destroy();
        this.pongGame = null;
      }

      await this.loadData();

      alert(`Game finished! Winner: ${winnerName}`);

    } catch (error) {
      console.error('Error recording match result:', error);
      alert('Failed to record match result. Please try again.');
    }
  }

  private renderActiveGamesSection(): void {
    this.activeGamesSection.innerHTML = '';
    this.activeGamesSection.className = 'bg-white border-b border-gray-200 p-4 h-48 overflow-y-auto';

    const title = document.createElement('h2');
    title.className = 'text-xl font-bold mb-3';
    title.textContent = 'Active Games';

    this.activeGamesSection.appendChild(title);

    // Handle final tournament winner display
    if (this.tournament?.status === 'completed' && this.tournament.winnerId) {
        const winner = this.players.find(p => p.id === this.tournament!.winnerId);
        const winnerName = winner ? winner.alias : `Player #${this.tournament.winnerId}`;

        const winnerCard = document.createElement('div');
        winnerCard.className = 'text-center p-6 bg-green-50 border-2 border-green-200 rounded-lg';

        const winnerTitle = document.createElement('h3');
        winnerTitle.className = 'text-2xl font-bold text-green-700';
        winnerTitle.textContent = `🏆 ${winnerName} is the champion!`;

        winnerCard.appendChild(winnerTitle);
        this.activeGamesSection.appendChild(winnerCard);
        return;
    }

    // Handle no active games (if tournament is not completed)
    if (this.activeGames.length === 0) {
      const noGames = document.createElement('div');
      noGames.className = 'text-gray-500 text-center py-4';
      noGames.textContent = 'No matches currently in progress or waiting to be started.';
      this.activeGamesSection.appendChild(noGames);
      return;
    }

    const isAnyGameActuallyPlaying = this.activeGames.some(game => game.status === 'playing');

    this.activeGames.forEach(game => {
      const gameCard = document.createElement('div');
      gameCard.className = 'border rounded-lg p-3 mb-3 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors';

      const gameHeader = document.createElement('div');
      gameHeader.className = 'flex justify-between items-center mb-2';

      const gameTitle = document.createElement('h4');
      gameTitle.className = 'font-semibold';
      gameTitle.textContent = `${game.player1Name} vs ${game.player2Name}`;

      const score = document.createElement('div');
      score.className = 'text-sm font-mono';
      score.textContent = `${game.player1Score} - ${game.player2Score}`;

      const statusBadge = document.createElement('span');
      statusBadge.className = 'text-xs px-2 py-1 rounded';

      const actionButton = document.createElement('button');
      actionButton.className = 'mt-2 w-full font-bold py-1 px-3 rounded text-sm transition duration-200';

      if (game.status === 'waiting') {
        statusBadge.className += ' bg-yellow-100 text-yellow-800';
        statusBadge.textContent = 'Waiting to Start';
        actionButton.textContent = 'Start Game';
        if (isAnyGameActuallyPlaying) {
          actionButton.className += ' bg-gray-400 text-gray-700 cursor-not-allowed';
          actionButton.disabled = true;
          const disabledMessage = document.createElement('p');
          disabledMessage.className = 'text-xs text-red-600 text-center mt-1';
          disabledMessage.textContent = 'Another game is in progress.';
          gameCard.appendChild(disabledMessage);
        } else {
          actionButton.className += ' bg-blue-600 hover:bg-blue-700 text-white';
          actionButton.addEventListener('click', async (e) => {
            e.stopPropagation();
            await this.startGameAndPlay(game);
          });
        }
      } else if (game.status === 'playing') {
        statusBadge.className += ' bg-green-100 text-green-800';
        statusBadge.textContent = 'In Progress';
        actionButton.className += ' bg-green-600 hover:bg-green-700 text-white';
        actionButton.textContent = 'Join Game';
        actionButton.addEventListener('click', (e) => {
          e.stopPropagation();
          this.currentGame = game;
          this.renderGameContainer();
          this.gameContainer.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        statusBadge.className += ' bg-gray-100 text-gray-800';
        statusBadge.textContent = game.status.charAt(0).toUpperCase() + game.status.slice(1);
        actionButton.className += ' bg-gray-400 text-gray-700 cursor-not-allowed';
        actionButton.textContent = game.status === 'finished' ? 'Game Finished' : 'View Game';
        actionButton.disabled = true;
      }

      gameHeader.appendChild(gameTitle);
      gameHeader.appendChild(score);
      gameCard.appendChild(gameHeader);
      gameCard.appendChild(statusBadge);
      gameCard.appendChild(actionButton);

      gameCard.addEventListener('click', () => {
        this.currentGame = game;
        this.renderGameContainer();
      });

      this.activeGamesSection.appendChild(gameCard);
    });
  }

  private startPongGame(): void {
    if (this.pongGame) {
      this.pongGame.destroy();
    }

    const match = this.currentRoundMatches.find(m => m.id === this.currentGame!.matchId);
    const player1 = match?.players?.[0];
    const player2 = match?.players?.[1];

    this.pongGame = new PongGame({
      player1Name: this.currentGame!.player1Name,
      player2Name: this.currentGame!.player2Name,
      player1Color: 'red',
      player2Color: 'blue',
      winningScore: 5,
      initialPlayer1Score: this.currentGame!.player1Score,
      initialPlayer2Score: this.currentGame!.player2Score,
      showControls: true,
      showResetButton: false,
      gameId: this.currentGame!.id,
      player1Id: player1?.id,
      player2Id: player2?.id,
      onGameEnd: async (leftScore: number, rightScore: number) => {
        await this.recordMatchResult(leftScore, rightScore);
      },
      onGameStateUpdate: async (gameState: any) => {
        await this.updateGameState(gameState);
      },
      onGameComplete: async (winnerId: number) => {
        await this.endGame(winnerId);
      }
    });

    const gameArea = document.getElementById(`pong-game-${this.currentGame!.id}`);
    if (gameArea) {
      const gameElement = this.pongGame.render();
      gameArea.appendChild(gameElement);
      this.pongGame.startGame();
    }
  }

  private resetCurrentGame(): void {
    if (this.currentGame && this.pongGame) {
      this.currentGame.player1Score = 0;
      this.currentGame.player2Score = 0;
      this.startPongGame();
      this.renderGameContainer();
    }
  }

  private async endCurrentGame(): Promise<void> {
    if (!this.currentGame) return;

    const isConfirmed = confirm('Are you sure you want to end this game?');
    if (!isConfirmed) return;

    try {
      // API를 통해 게임을 finished 상태로 변경
      const success = await this.api.endGame(this.currentGame.id, 0);
      if (!success) {
        throw new Error('Failed to end game');
      }

      // 로컬 상태 업데이트
      const gameIndex = this.activeGames.findIndex(g => g.id === this.currentGame!.id);
      if (gameIndex !== -1) {
        this.activeGames[gameIndex].status = 'finished';
      }

      // 게임 정리
      if (this.pongGame) {
        this.pongGame.destroy();
        this.pongGame = null;
      }

      this.currentGame = null;
      this.selectedMatchId = null;

      // UI 갱신
      this.renderActiveGamesSection();
      this.renderGameContainer();
      this.renderMatchesSection();

      alert('Game ended successfully!');

    } catch (error) {
      console.error('Failed to end game:', error);
      alert('Failed to end game. Please try again.');
    }
  }
}
