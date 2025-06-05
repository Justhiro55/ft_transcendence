import { api } from '../utils/api.js';

interface TournamentPlayer {
  id: number;
  alias: string;
}

export class Tournament {
  private element: HTMLElement;
  private players: TournamentPlayer[] = [];
  private availablePlayers: TournamentPlayer[] = [];
  private currentTournament: any = null;
  private matches: any[] = [];
  private elementRegister: HTMLDivElement;
  private elementMatches: HTMLDivElement;
  private elementCurrentMatch: HTMLDivElement;
  private onStartMatch: (player1: TournamentPlayer, player2: TournamentPlayer, gameId?: string, matchId?: string) => void;
  private currentGame: any = null;

  constructor(onStartMatch: (player1: TournamentPlayer, player2: TournamentPlayer, gameId?: string, matchId?: string) => void) {
    this.element = document.createElement('div');
    this.element.className = 'bg-white rounded-lg shadow-md p-6 mb-6';

    this.elementRegister = document.createElement('div');
    this.elementMatches = document.createElement('div');
    this.elementCurrentMatch = document.createElement('div');

    this.onStartMatch = onStartMatch;

    this.loadAvailablePlayers();
    this.loadTournaments();
  }

  private async loadAvailablePlayers(): Promise<void> {
    try {
      this.availablePlayers = await api.getAllPlayers();
      this.render();
    } catch (error) {
      console.error('Error loading players:', error);
    }
  }

      private async loadTournaments(): Promise<void> {
    try {
      const tournaments = await api.getAllTournaments();
      console.log('Loaded tournaments:', tournaments);

      const activeTournament = tournaments.find(t => t.status === 'ongoing' || t.status === 'registration');
      console.log('Active tournament found:', activeTournament);

      if (activeTournament) {
        const [tournamentDetails, userPlayers] = await Promise.all([
          api.getTournamentById(activeTournament.id),
          api.getUserPlayers()
        ]);

        this.currentTournament = tournamentDetails;
        console.log('Current tournament details:', this.currentTournament);

        if (this.currentTournament) {
          this.players = await api.getTournamentPlayers(this.currentTournament.id, this.currentTournament, userPlayers);
          console.log('Tournament players:', this.players);

          this.matches = [];
          if (this.currentTournament.status === 'active') {
            this.matches = await api.getTournamentMatches(this.currentTournament.id, this.currentTournament);
          }
        }
      }

      this.render();
    } catch (error) {
      console.error('Error loading tournaments:', error);
    }
  }

  private async loadMatches(): Promise<void> {
    if (!this.currentTournament) return;

    try {
      this.matches = await api.getTournamentMatches(this.currentTournament.id, this.currentTournament);
      this.render();
    } catch (error) {
      console.error('Error loading matches:', error);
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

    if (this.availablePlayers.length > 0 && this.currentTournament && this.currentTournament.status === 'registration') {
      const addPlayerSection = document.createElement('div');
      addPlayerSection.className = 'mb-4';

      const addPlayerTitle = document.createElement('h4');
      addPlayerTitle.className = 'text-lg font-medium mb-2';
      addPlayerTitle.textContent = 'Add Players';

      const playerSelect = document.createElement('select');
      playerSelect.className = 'flex-grow px-4 py-2 border border-gray-300 rounded-md mr-2';

      const defaultOption = document.createElement('option');
      defaultOption.value = '';
      defaultOption.textContent = 'Select a player';
      playerSelect.appendChild(defaultOption);

      this.availablePlayers.forEach(player => {
        if (!this.players.find(p => p.id === player.id)) {
          const option = document.createElement('option');
          option.value = player.id.toString();
          option.textContent = player.alias;
          playerSelect.appendChild(option);
        }
      });

      const addButton = document.createElement('button');
      addButton.className = 'bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700';
      addButton.textContent = 'Add Player';
      addButton.addEventListener('click', async () => {
        if (playerSelect.value) {
          await this.addPlayerToTournament(parseInt(playerSelect.value));
        }
      });

      const addPlayerForm = document.createElement('div');
      addPlayerForm.className = 'flex gap-2';
      addPlayerForm.appendChild(playerSelect);
      addPlayerForm.appendChild(addButton);

      addPlayerSection.appendChild(addPlayerTitle);
      addPlayerSection.appendChild(addPlayerForm);
      this.elementRegister.appendChild(addPlayerSection);
    }

    const playerList = document.createElement('div');
    playerList.className = 'mt-4';

    const playerListTitle = document.createElement('h4');
    playerListTitle.className = 'text-lg font-medium mb-2';
    playerListTitle.textContent = 'Tournament Players';

    const playerGrid = document.createElement('div');
    playerGrid.className = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2';

    this.players.forEach(player => {
      const playerCard = document.createElement('div');
      playerCard.className = 'bg-gray-100 p-2 rounded-md flex justify-between items-center';

      const playerName = document.createElement('span');
      playerName.textContent = player.alias;

      if (this.currentTournament && this.currentTournament.status === 'registration') {
        const removeButton = document.createElement('button');
        removeButton.className = 'text-red-600 hover:text-red-800';
        removeButton.innerHTML = '&times;';
        removeButton.addEventListener('click', async () => {
          await this.removePlayerFromTournament(player.id);
        });
        playerCard.appendChild(playerName);
        playerCard.appendChild(removeButton);
      } else {
        playerCard.appendChild(playerName);
      }

      playerGrid.appendChild(playerCard);
    });

    if (this.currentTournament && this.currentTournament.status === 'registration') {
      const startTournamentButton = document.createElement('button');
      startTournamentButton.className = 'mt-4 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 w-full';
      startTournamentButton.textContent = 'Start Tournament';
      startTournamentButton.disabled = this.players.length < 2;

      if (this.players.length < 2) {
        startTournamentButton.className += ' opacity-50 cursor-not-allowed';
      }

      startTournamentButton.addEventListener('click', async () => {
        await this.startTournament();
      });

      playerList.appendChild(playerListTitle);
      playerList.appendChild(playerGrid);
      this.elementRegister.appendChild(playerList);
      this.elementRegister.appendChild(startTournamentButton);
    } else {
      playerList.appendChild(playerListTitle);
      playerList.appendChild(playerGrid);
      this.elementRegister.appendChild(playerList);
    }
  }

  private renderMatchesSection(): void {
    this.elementMatches.innerHTML = '';
    this.elementMatches.className = 'mb-6 p-4 border border-gray-200 rounded-lg';

    const matchesTitle = document.createElement('h3');
    matchesTitle.className = 'text-xl font-semibold mb-3';
    matchesTitle.textContent = 'Tournament Matches';

    if (this.matches.length === 0) {
      const noMatches = document.createElement('p');
      noMatches.className = 'text-gray-500 italic';
      noMatches.textContent = 'No matches scheduled yet. Add players and start the tournament.';

      this.elementMatches.appendChild(matchesTitle);
      this.elementMatches.appendChild(noMatches);
      return;
    }

    const matchesList = document.createElement('div');
    matchesList.className = 'space-y-2';

    this.matches.forEach((match) => {
      const matchCard = document.createElement('div');
      matchCard.className =
        'p-3 border rounded-md ' +
        (match.winnerId ? 'bg-gray-100' : 'bg-white') +
        (match.status === 'active' ? ' border-blue-500 border-2' : ' border-gray-200');

      const matchHeader = document.createElement('div');
      matchHeader.className = 'flex justify-between items-center';

      const player1Name = match.player1?.alias || 'TBD';
      const player2Name = match.player2?.alias || 'TBD';

      const matchTitle = document.createElement('span');
      matchTitle.className = 'font-medium';
      matchTitle.textContent = `Round ${match.round}: ${player1Name} vs ${player2Name}`;

      const matchStatus = document.createElement('span');
      matchStatus.className = match.winnerId ? 'text-green-600' : 'text-orange-500';
      matchStatus.textContent = match.winnerId ? 'Completed' : match.status === 'playing' ? 'Playing' : 'Waiting';

      matchHeader.appendChild(matchTitle);
      matchHeader.appendChild(matchStatus);

      const matchDetails = document.createElement('div');
      matchDetails.className = 'mt-2';

      if (match.winnerId && match.winner) {
        const winner = document.createElement('p');
        winner.className = 'font-semibold';
        winner.textContent = `Winner: ${match.winner.alias}`;
        matchDetails.appendChild(winner);
      } else if (match.status === 'waiting' && match.player1 && match.player2) {
        const playButton = document.createElement('button');
        playButton.className = 'mt-2 bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700 text-sm';
        playButton.textContent = 'Start Match';
        playButton.addEventListener('click', async () => {
          await this.startMatch(match);
        });
        matchDetails.appendChild(playButton);
      }

      matchCard.appendChild(matchHeader);
      matchCard.appendChild(matchDetails);
      matchesList.appendChild(matchCard);
    });

    this.elementMatches.appendChild(matchesTitle);
    this.elementMatches.appendChild(matchesList);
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
      const tournament = await api.createTournament(name);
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

  private async addPlayerToTournament(playerId: number): Promise<void> {
    if (!this.currentTournament) return;

    try {
      const success = await api.addPlayerToTournament(this.currentTournament.id, playerId);
      console.log('Add player result:', success);
      if (success) {
        const player = this.availablePlayers.find(p => p.id === playerId);
        if (player && !this.players.find(p => p.id === playerId)) {
          this.players.push(player);
          this.render();
        }
      }
    } catch (error) {
      console.error('Error adding player to tournament:', error);
    }
  }

  private async removePlayerFromTournament(playerId: number): Promise<void> {
    if (!this.currentTournament) return;

    try {
      const success = await api.removePlayerFromTournament(this.currentTournament.id, playerId);
      if (success) {
        this.players = this.players.filter(player => player.id !== playerId);
        this.render();
      }
    } catch (error) {
      console.error('Error removing player from tournament:', error);
    }
  }

  private async startTournament(): Promise<void> {
    if (!this.currentTournament || this.players.length < 2) return;

    try {
      const success = await api.startTournament(this.currentTournament.id);
      if (success) {
        this.currentTournament.status = 'active';
        await this.loadMatches();
      }
    } catch (error) {
      console.error('Error starting tournament:', error);
    }
  }

  private async startMatch(match: any): Promise<void> {
    if (!this.currentTournament || !match.player1 || !match.player2) return;

    try {
      const game = await api.createGameForMatch(this.currentTournament.id, match.id);
      if (game) {
        this.currentGame = game;
        this.onStartMatch(match.player1, match.player2, game.id, match.id);
      }
    } catch (error) {
      console.error('Error starting match:', error);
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

      await api.updateGameScore(this.currentGame.id, activeMatch.player1.id, player1Score);
      await api.updateGameScore(this.currentGame.id, activeMatch.player2.id, player2Score);
      await api.endGame(this.currentGame.id, winnerId);

      const success = await api.setMatchResult(this.currentTournament.id, activeMatch.id, winnerId);
      if (success) {
        await this.loadMatches();
        this.currentGame = null;
      }
    } catch (error) {
      console.error('Error updating match result:', error);
    }
  }
}
