import { Header } from '../components/Header.js';
import { Footer } from '../components/Footer.js';
import { PongGame } from '../components/PongGame.js';
import { TournamentSidebar } from '../components/TournamentSidebar.js';
import { TournamentMatches } from '../components/TournamentMatches.js';
import { GameContainer } from '../components/GameContainer.js';
import { Api } from '../utils/api.js';
import type { GameState } from '../components/PongGame.js';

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

  private tournamentSidebar: TournamentSidebar | null = null;
  private tournamentMatches: TournamentMatches | null = null;
  private gameContainer: GameContainer;

  constructor(params?: Record<string, string>) {
    this.tournamentId = params?.id ? parseInt(params.id) : 1;
    this.element = document.createElement('div');
    this.element.className = 'min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col';

    this.api = new Api();
    this.header = new Header();
    this.footer = new Footer();

    this.gameContainer = new GameContainer({
      onExitGame: () => this.exitGame(),
      onConfirmEndGame: () => this.confirmEndGame(),
      showToast: (message: string, type: 'success' | 'error' | 'info') => this.showToast(message, type)
    });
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
      this.gameContainer.setPongGame(this.pongGame);
      main.appendChild(this.gameContainer.render());
    } else {
      if (!this.tournamentSidebar) {
        this.tournamentSidebar = new TournamentSidebar(this.tournament, {
          onPlayerRegister: (alias: string) => this.registerPlayer(alias),
          onPlayerRemove: (player: Player) => this.handleRemovePlayer(player),
          onTournamentStart: () => this.startTournament(),
          onNavigateBack: () => {
            interface CustomWindow extends Window {
              router?: { navigate: (path: string) => void };
            }
            (window as CustomWindow).router?.navigate('/tournaments');
          }
        });
      } else {
        this.tournamentSidebar.updateTournament(this.tournament);
      }

      if (!this.tournamentMatches) {
        this.tournamentMatches = new TournamentMatches(
          this.tournament,
          this.announcement,
          this.allMatches,
          {
            onStartGame: (match: TournamentMatch, button: HTMLButtonElement) => this.handleStartGame(match, button),
            onJoinGame: (gameId: string, match: TournamentMatch) => this.startGame(gameId, match)
          }
        );
      } else {
        this.tournamentMatches.updateData(this.tournament, this.announcement, this.allMatches);
      }

      main.appendChild(this.tournamentSidebar.render());

      const rightContent = document.createElement('div');
      rightContent.className = 'flex-1 flex flex-col px-8 pt-8 min-w-0 max-w-6xl mx-auto border-t border-b border-r border-white/20';

      rightContent.appendChild(this.tournamentMatches.renderMatchesSection());
      rightContent.appendChild(this.tournamentMatches.renderCurrentMatchSection());

      main.appendChild(rightContent);
    }

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    return this.element;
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
        this.render();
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
        if (this.tournament.players) {
          this.tournament.players = this.tournament.players.filter(p => p.id !== player.id);
        }

        this.showToast(`Player "${player.alias}" removed successfully!`, 'success');
        this.render();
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

  private startGame(gameId: string, match: TournamentMatch): void {
    this.isGameActive = true;
    this.currentMatch = match;

    const p1 = match.players[0];
    const p2 = match.players[1];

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

  destroy(): void {
    if (this.pongGame) this.pongGame.destroy();
    if (this.gameContainer) this.gameContainer.destroy();
    if (this.tournamentSidebar) this.tournamentSidebar.destroy();
    if (this.tournamentMatches) this.tournamentMatches.destroy();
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
