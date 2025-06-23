import { Header, Footer } from '@shared/components/index.js';
import { GameContainer } from '@features/game/components/GameContainer.js';
import { TournamentSidebar } from '../components/TournamentSidebar.js';
import { TournamentMatches } from '../components/TournamentMatches.js';
import { TournamentStore } from '../store/TournamentStore.js';
import { TournamentService } from '../services/TournamentService.js';
import { GameManager } from '../services/GameManager.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import type { TournamentMatch, Player } from '../types/index.js';
import type { GameState } from '@features/game/types/index.js';

export class TournamentDetailPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private tournamentId: number;
  private tournamentStore: TournamentStore;
  private tournamentService: TournamentService;
  private gameManager: GameManager;
  private notificationStore: NotificationStore;
  private gameContainer: GameContainer;
  private tournamentSidebar: TournamentSidebar | null = null;
  private tournamentMatches: TournamentMatches | null = null;

  constructor(params?: Record<string, string>) {
    this.tournamentId = params?.id ? parseInt(params.id) : 1;
    this.element = document.createElement('div');
    this.element.className = 'min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col';

    this.tournamentStore = new TournamentStore();
    this.tournamentService = new TournamentService();
    this.gameManager = new GameManager();
    this.notificationStore = NotificationStore.getInstance();
    this.header = new Header();
    this.footer = new Footer();

    this.gameContainer = new GameContainer({
      onExitGame: () => this.handleExitGame(),
      onConfirmEndGame: () => this.handleConfirmEndGame()
    });

    this.setupStoreSubscription();
  }

  async initialize(): Promise<HTMLElement> {
    await this.tournamentStore.loadTournament(this.tournamentId);
    return this.render();
  }

  private setupStoreSubscription(): void {
    this.tournamentStore.subscribe(() => {
      this.render();
    });
  }

  public render(): HTMLElement {
    const state = this.tournamentStore.getCurrentState();

    if (state.loading) {
      return this.renderLoading();
    }

    if (state.error || !state.tournament) {
      return this.renderError(state.error || 'Tournament not found');
    }

    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'grow flex';

    if (state.isGameActive) {
      this.renderGameView(main);
    } else {
      this.renderTournamentView(main, state);
    }

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());

    return this.element;
  }

  private renderLoading(): HTMLElement {
    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'grow flex items-center justify-center';
    main.textContent = 'Loading tournament...';

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());
    return this.element;
  }

  private renderError(errorMessage: string): HTMLElement {
    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'grow flex items-center justify-center';
    main.textContent = errorMessage;

    this.element.appendChild(main);
    this.element.appendChild(this.footer.render());
    return this.element;
  }

  private renderGameView(main: HTMLElement): void {
    const pongGame = this.gameManager.getCurrentGame();
    if (pongGame) {
      this.gameContainer.setPongGame(pongGame);
      main.appendChild(this.gameContainer.render());
    } else {
      const loadingDiv = document.createElement('div');
      loadingDiv.className = 'flex-1 flex items-center justify-center';
      loadingDiv.innerHTML = `
        <div class="text-center">
          <div class="text-xl mb-4">🎮 Starting Game...</div>
          <div class="text-gray-400">Please wait while the game loads</div>
        </div>
      `;
      main.appendChild(loadingDiv);
    }
  }

  private renderTournamentView(main: HTMLElement, state: any): void {
    if (!this.tournamentSidebar) {
      this.tournamentSidebar = new TournamentSidebar(state.tournament, {
        onPlayerRegister: (alias: string) => this.tournamentStore.registerPlayer(alias),
        onPlayerRemove: (player: Player) => this.tournamentStore.removePlayer(player),
        onTournamentStart: () => this.tournamentStore.startTournament(),
        onNavigateBack: this.handleNavigateBack
      });
    } else {
      this.tournamentSidebar.updateTournament(state.tournament);
    }

    if (!this.tournamentMatches) {
      this.tournamentMatches = new TournamentMatches(
        state.tournament,
        state.announcement,
        state.allMatches,
        {
          onStartGame: (match: TournamentMatch, button: HTMLButtonElement) => this.handleStartGame(match, button),
          onJoinGame: (gameId: string, match: TournamentMatch) => this.handleJoinGame(gameId, match)
        }
      );
    } else {
      this.tournamentMatches.updateData(state.tournament, state.announcement, state.allMatches);
    }

    main.appendChild(this.tournamentSidebar.render());

    const rightContent = document.createElement('div');
    rightContent.className = 'flex-1 flex flex-col px-8 pt-8 min-w-0 max-w-6xl mx-auto border-t border-b border-r border-white/20';

    rightContent.appendChild(this.tournamentMatches.renderMatchesSection());
    rightContent.appendChild(this.tournamentMatches.renderCurrentMatchSection());

    main.appendChild(rightContent);
  }

  private async handleStartGame(match: TournamentMatch, button: HTMLButtonElement): Promise<void> {
    const state = this.tournamentStore.getState();
    if (!state.tournament) return;

    button.textContent = 'Starting...';
    button.disabled = true;

    try {
      const gameId = await this.tournamentService.createGameForMatch(state.tournament.id, match.id);

      if (!gameId) {
        this.notificationStore.error('Failed to create game');
        return;
      }

      this.handleJoinGame(gameId, match);
    } catch (error: unknown) {
      console.error('Error creating/starting game:', error);
      this.notificationStore.error('Failed to start game');
    } finally {
      button.textContent = 'Start Game';
      button.disabled = false;
    }
  }

  private handleJoinGame(gameId: string, match: TournamentMatch): void {
    this.tournamentStore.startGame(gameId, match);

    this.gameManager.createGame(match, gameId, {
      onGameEnd: async () => await this.handleGameEnd(),
      onGameComplete: async (winnerId: number) => {
        try {
          await this.tournamentStore.setMatchResult(match.id, winnerId);
          await this.handleGameEndAfterMatchResult();
        } catch (error) {
          console.error('Error handling game completion:', error);
          await this.handleGameEnd();
        }
      },
      onGameStateUpdate: async (gameState: GameState) => {
        await this.tournamentStore.updateGameState(gameId, gameState as unknown as Record<string, unknown>);
      }
    });

    setTimeout(() => {
      this.gameManager.startGame();
      this.render();
    }, 100);
  }

  private async handleGameEnd(): Promise<void> {
    this.notificationStore.info('Game ended! Returning to tournament...');
    this.gameManager.destroy();
    await this.tournamentStore.endGame();
  }

  private async handleGameEndAfterMatchResult(): Promise<void> {
    this.notificationStore.info('Game ended! Returning to tournament...');
    this.gameManager.destroy();
    await this.tournamentStore.endGame(true);
  }

  private handleConfirmEndGame(): void {
    const validation = this.gameManager.validateGameEnd();

    if (!validation.isValid) {
      this.notificationStore.error(validation.error || 'Cannot end game');
      return;
    }

    this.showEndGameConfirmation();
  }

  private showEndGameConfirmation(): void {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';

    const modalContent = document.createElement('div');
    modalContent.className = 'bg-white rounded-lg p-6 max-w-md mx-4 text-center shadow-md border border-gray-200 text-gray-800';

    const title = document.createElement('h3');
    title.className = 'text-xl font-bold mb-4 text-red-600';
    title.textContent = '⚠️ End Game Confirmation';

    const scores = this.gameManager.getScores();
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
      const winnerId = this.gameManager.determineWinner();
      const state = this.tournamentStore.getState();

      if (winnerId && state.currentMatch) {
        void this.tournamentStore.setMatchResult(state.currentMatch.id, winnerId);
      }

      void this.handleGameEnd();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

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

  private async handleExitGame(): Promise<void> {
    this.gameManager.destroy();
    await this.tournamentStore.endGame();
  }

  private handleNavigateBack = (): void => {
    interface CustomWindow extends Window {
      router?: { navigate: (path: string) => void };
    }
    (window as CustomWindow).router?.navigate('/tournaments');
  };

  destroy(): void {
    this.gameManager.destroy();
    if (this.gameContainer) this.gameContainer.destroy();
    if (this.tournamentSidebar) this.tournamentSidebar.destroy();
    if (this.tournamentMatches) this.tournamentMatches.destroy();
  }
}
