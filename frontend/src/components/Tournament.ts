interface Player {
  id: string;
  alias: string;
}

interface Match {
  id: string;
  player1: Player;
  player2: Player;
  score1: number;
  score2: number;
  isFinished: boolean;
  winner?: Player;
}

export class Tournament {
  private element: HTMLElement;
  private players: Player[] = [];
  private matches: Match[] = [];
  private currentMatchIndex: number = -1;
  private elementRegister: HTMLDivElement;
  private elementMatches: HTMLDivElement;
  private elementCurrentMatch: HTMLDivElement;
  private onStartMatch: (player1: Player, player2: Player) => void;

  constructor(onStartMatch: (player1: Player, player2: Player) => void) {
    this.element = document.createElement('div');
    this.element.className = 'bg-white rounded-lg shadow-md p-6 mb-6';

    this.elementRegister = document.createElement('div');
    this.elementMatches = document.createElement('div');
    this.elementCurrentMatch = document.createElement('div');

    this.onStartMatch = onStartMatch;
  }

  public render(): HTMLElement {
    this.element.innerHTML = '';

    const title = document.createElement('h2');
    title.className = 'text-2xl font-bold mb-4';
    title.textContent = 'Pong Tournament';

    this.renderRegistrationSection();
    this.renderMatchesSection();
    this.renderCurrentMatchSection();

    this.element.appendChild(title);
    this.element.appendChild(this.elementRegister);
    this.element.appendChild(this.elementMatches);
    this.element.appendChild(this.elementCurrentMatch);

    return this.element;
  }

  private renderRegistrationSection(): void {
    this.elementRegister.innerHTML = '';
    this.elementRegister.className =
      'mb-6 p-4 border border-gray-200 rounded-lg';

    const registerTitle = document.createElement('h3');
    registerTitle.className = 'text-xl font-semibold mb-3';
    registerTitle.textContent = 'Player Registration';

    const form = document.createElement('form');
    form.className = 'flex gap-2 mb-4';

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Enter player alias';
    input.className = 'flex-grow px-4 py-2 border border-gray-300 rounded-md';
    input.required = true;

    const button = document.createElement('button');
    button.type = 'submit';
    button.className =
      'bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700';
    button.textContent = 'Add Player';

    form.appendChild(input);
    form.appendChild(button);

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (input.value.trim()) {
        this.addPlayer(input.value.trim());
        input.value = '';
        this.render();
      }
    });

    const playerList = document.createElement('div');
    playerList.className = 'mt-4';

    const playerListTitle = document.createElement('h4');
    playerListTitle.className = 'text-lg font-medium mb-2';
    playerListTitle.textContent = 'Registered Players';

    const playerGrid = document.createElement('div');
    playerGrid.className =
      'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2';

    this.players.forEach(player => {
      const playerCard = document.createElement('div');
      playerCard.className =
        'bg-gray-100 p-2 rounded-md flex justify-between items-center';

      const playerName = document.createElement('span');
      playerName.textContent = player.alias;

      const removeButton = document.createElement('button');
      removeButton.className = 'text-red-600 hover:text-red-800';
      removeButton.innerHTML = '&times;';
      removeButton.addEventListener('click', () => {
        this.removePlayer(player.id);
        this.render();
      });

      playerCard.appendChild(playerName);
      playerCard.appendChild(removeButton);
      playerGrid.appendChild(playerCard);
    });

    const startTournamentButton = document.createElement('button');
    startTournamentButton.className =
      'mt-4 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 w-full';
    startTournamentButton.textContent = 'Start Tournament';
    startTournamentButton.disabled = this.players.length < 2;

    if (this.players.length < 2) {
      startTournamentButton.className += ' opacity-50 cursor-not-allowed';
    }

    startTournamentButton.addEventListener('click', () => {
      this.startTournament();
      this.render();
    });

    playerList.appendChild(playerListTitle);
    playerList.appendChild(playerGrid);

    this.elementRegister.appendChild(registerTitle);
    this.elementRegister.appendChild(form);
    this.elementRegister.appendChild(playerList);
    this.elementRegister.appendChild(startTournamentButton);
  }

  private renderMatchesSection(): void {
    this.elementMatches.innerHTML = '';
    this.elementMatches.className =
      'mb-6 p-4 border border-gray-200 rounded-lg';

    const matchesTitle = document.createElement('h3');
    matchesTitle.className = 'text-xl font-semibold mb-3';
    matchesTitle.textContent = 'Tournament Matches';

    if (this.matches.length === 0) {
      const noMatches = document.createElement('p');
      noMatches.className = 'text-gray-500 italic';
      noMatches.textContent =
        'No matches scheduled yet. Add players and start the tournament.';

      this.elementMatches.appendChild(matchesTitle);
      this.elementMatches.appendChild(noMatches);
      return;
    }

    const matchesList = document.createElement('div');
    matchesList.className = 'space-y-2';

    this.matches.forEach((match, index) => {
      const matchCard = document.createElement('div');
      matchCard.className =
        'p-3 border rounded-md ' +
        (match.isFinished ? 'bg-gray-100' : 'bg-white') +
        (index === this.currentMatchIndex
          ? ' border-blue-500 border-2'
          : ' border-gray-200');

      const matchHeader = document.createElement('div');
      matchHeader.className = 'flex justify-between items-center';

      const matchTitle = document.createElement('span');
      matchTitle.className = 'font-medium';
      matchTitle.textContent = `Match ${index + 1}: ${match.player1.alias} vs ${match.player2.alias}`;

      const matchStatus = document.createElement('span');
      matchStatus.className = match.isFinished
        ? 'text-green-600'
        : 'text-orange-500';
      matchStatus.textContent = match.isFinished ? 'Completed' : 'Pending';

      matchHeader.appendChild(matchTitle);
      matchHeader.appendChild(matchStatus);

      const matchDetails = document.createElement('div');
      matchDetails.className = 'mt-2';

      if (match.isFinished) {
        const score = document.createElement('p');
        score.className = 'text-gray-700';
        score.textContent = `Score: ${match.score1} - ${match.score2}`;

        const winner = document.createElement('p');
        winner.className = 'font-semibold';
        winner.textContent = `Winner: ${match.winner?.alias || 'Unknown'}`;

        matchDetails.appendChild(score);
        matchDetails.appendChild(winner);
      } else if (index === this.currentMatchIndex) {
        const playButton = document.createElement('button');
        playButton.className =
          'mt-2 bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700 text-sm';
        playButton.textContent = 'Play This Match';
        playButton.addEventListener('click', () => {
          this.startMatch(index);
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

    if (
      this.currentMatchIndex === -1 ||
      this.currentMatchIndex >= this.matches.length
    ) {
      this.elementCurrentMatch.className = 'hidden';
      return;
    }

    this.elementCurrentMatch.className =
      'p-4 border border-blue-500 rounded-lg bg-blue-50';

    const currentMatch = this.matches[this.currentMatchIndex];

    const currentMatchTitle = document.createElement('h3');
    currentMatchTitle.className = 'text-xl font-semibold mb-3 text-blue-800';
    currentMatchTitle.textContent = 'Current Match';

    const currentMatchDetails = document.createElement('div');
    currentMatchDetails.className = 'text-center mb-4';

    const vsText = document.createElement('div');
    vsText.className =
      'flex items-center justify-center text-2xl font-bold my-3';

    const player1 = document.createElement('span');
    player1.className = 'text-red-600';
    player1.textContent = currentMatch.player1.alias;

    const vs = document.createElement('span');
    vs.className = 'mx-3 text-gray-700';
    vs.textContent = 'VS';

    const player2 = document.createElement('span');
    player2.className = 'text-blue-600';
    player2.textContent = currentMatch.player2.alias;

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
    controlsText.textContent =
      'Player 1 (Red): W (up), S (down) | Player 2 (Blue): Arrow Up, Arrow Down';

    controls.appendChild(controlsTitle);
    controls.appendChild(controlsText);

    const playButton = document.createElement('button');
    playButton.className =
      'mt-4 bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 w-full text-lg';
    playButton.textContent = 'Start Match';
    playButton.addEventListener('click', () => {
      this.startMatch(this.currentMatchIndex);
    });

    currentMatchDetails.appendChild(vsText);

    this.elementCurrentMatch.appendChild(currentMatchTitle);
    this.elementCurrentMatch.appendChild(currentMatchDetails);
    this.elementCurrentMatch.appendChild(controls);
    this.elementCurrentMatch.appendChild(playButton);
  }

  private addPlayer(alias: string): void {
    const newPlayer: Player = {
      id: Math.random().toString(36).substring(2, 9),
      alias: alias,
    };

    this.players.push(newPlayer);
  }

  private removePlayer(id: string): void {
    this.players = this.players.filter(player => player.id !== id);
  }

  private startTournament(): void {
    if (this.players.length < 2) return;

    this.matches = [];
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const match: Match = {
          id: Math.random().toString(36).substring(2, 9),
          player1: this.players[i],
          player2: this.players[j],
          score1: 0,
          score2: 0,
          isFinished: false,
        };

        this.matches.push(match);
      }
    }

    this.currentMatchIndex = 0;
  }

  private startMatch(index: number): void {
    if (index < 0 || index >= this.matches.length) return;

    const match = this.matches[index];
    this.onStartMatch(match.player1, match.player2);
  }

  public updateMatchResult(player1Score: number, player2Score: number): void {
    if (
      this.currentMatchIndex === -1 ||
      this.currentMatchIndex >= this.matches.length
    )
      return;

    const match = this.matches[this.currentMatchIndex];
    match.score1 = player1Score;
    match.score2 = player2Score;
    match.isFinished = true;

    if (player1Score > player2Score) {
      match.winner = match.player1;
    } else if (player2Score > player1Score) {
      match.winner = match.player2;
    }

    if (this.currentMatchIndex < this.matches.length - 1) {
      this.currentMatchIndex++;
    } else {
      this.currentMatchIndex = -1;
    }

    this.render();
  }
}
