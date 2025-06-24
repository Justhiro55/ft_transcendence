import { Container, Header, Footer } from '@shared/components/index.js';
import { GameContainer } from '@features/game/components/GameContainer.js';
import { TournamentSidebar } from '../components/TournamentSidebar.js';
import { TournamentMatches } from '../components/TournamentMatches.js';
import { LoadingView } from '../components/LoadingView.js';
import { ErrorView } from '../components/ErrorView.js';
import { GameLoadingView } from '../components/GameLoadingView.js';
import { EndGameModal, type EndGameModalOptions } from '../components/EndGameModal.js';
import { tournamentStore } from '../store/TournamentStore.js';
import { TournamentService } from '../services/TournamentService.js';
import { GameManager } from '../services/GameManager.js';
import { NotificationStore } from '../../../shared/store/NotificationStore.js';
import { TournamentDetailPageConstants } from '../constants/TournamentDetailPageConstants.js';
import type { TournamentMatch, Player, TournamentState } from '../types/index.js';
import type { GameState } from '@features/game/types/index.js';

export class TournamentDetailPage {
  private element: HTMLElement;
  private tournamentId: number;
  private tournamentService: TournamentService;
  private gameManager: GameManager;
  private notificationStore: NotificationStore;
  private gameContainer: GameContainer;
  private tournamentSidebar: TournamentSidebar | null = null;
  private tournamentMatches: TournamentMatches | null = null;
  private loadingView: LoadingView;
  private errorView: ErrorView;
  private gameLoadingView: GameLoadingView;
  private header: Header;
  private footer: Footer;
  private unsubscribe: (() => void) | null = null;

  constructor(params?: Record<string, string>) {
    this.tournamentId = params?.id ? parseInt(params.id) : TournamentDetailPageConstants.DEFAULT_VALUES.TOURNAMENT_ID;
    this.element = document.createElement('div');
    this.element.className = TournamentDetailPageConstants.CSS_CLASSES.CONTAINER;

    this.tournamentService = new TournamentService();
    this.gameManager = new GameManager();
    this.notificationStore = NotificationStore.getInstance();
    this.header = new Header();
    this.footer = new Footer();
    this.loadingView = new LoadingView();
    this.errorView = new ErrorView();
    this.gameLoadingView = new GameLoadingView();

    this.gameContainer = new GameContainer({
      onExitGame: () => this.handleExitGame(),
      onConfirmEndGame: () => this.handleConfirmEndGame()
    });
  }

  async initialize(): Promise<HTMLElement> {
    this.setupStoreSubscription();
    await tournamentStore.loadTournament(this.tournamentId);
    return this.render();
  }

  private setupStoreSubscription(): void {
    this.unsubscribe = tournamentStore.subscribe((_state: TournamentState) => {
      this.render();
    });
  }

  public render(): HTMLElement {
    const state = tournamentStore.getState();

    if (state.loading) {
      return this.loadingView.render();
    }

    if (state.error || !state.tournament) {
      return this.errorView.render(state.error || TournamentDetailPageConstants.MESSAGES.TOURNAMENT_NOT_FOUND);
    }

    this.element.innerHTML = '';
    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = TournamentDetailPageConstants.CSS_CLASSES.MAIN;

    if (state.isGameActive) {
      this.renderGameView(main);
    } else {
      this.renderTournamentView(main, state);
    }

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
      main.appendChild(this.gameLoadingView.render());
    }
  }

  private renderTournamentView(main: HTMLElement, state: TournamentState): void {
    if (!state.tournament) return;

    if (!this.tournamentSidebar) {
      this.tournamentSidebar = new TournamentSidebar(state.tournament, {
        onPlayerRegister: (alias: string) => tournamentStore.registerPlayer(alias),
        onPlayerRemove: (player: Player) => tournamentStore.removePlayer(player),
        onTournamentStart: () => tournamentStore.startTournament(),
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

    const rightContent = Container({
      className: TournamentDetailPageConstants.CSS_CLASSES.RIGHT_CONTENT,
      children: [
        this.tournamentMatches.renderMatchesSection(),
        this.tournamentMatches.renderCurrentMatchSection()
      ]
    });

    main.appendChild(rightContent);
  }

  private async handleStartGame(match: TournamentMatch, button: HTMLButtonElement): Promise<void> {
    const state = tournamentStore.getState();
    if (!state.tournament) return;

    button.textContent = TournamentDetailPageConstants.MESSAGES.BUTTON_STARTING;
    button.disabled = true;

    try {
      const gameId = await this.tournamentService.createGameForMatch(state.tournament.id, match.id);

      if (!gameId) {
        this.notificationStore.error(TournamentDetailPageConstants.MESSAGES.FAILED_CREATE_GAME);
        return;
      }

      this.handleJoinGame(gameId, match);
    } catch (error: unknown) {
      console.error('Error creating/starting game:', error);
      this.notificationStore.error(TournamentDetailPageConstants.MESSAGES.FAILED_START_GAME);
    } finally {
      button.textContent = TournamentDetailPageConstants.MESSAGES.BUTTON_START_GAME;
      button.disabled = false;
    }
  }

  private handleJoinGame(gameId: string, match: TournamentMatch): void {
    tournamentStore.startGame(gameId, match);

    this.gameManager.createGame(match, gameId, {
      // eslint-disable-next-line @typescript-eslint/no-misused-promises
      onGameEnd: async () => {
        await this.handleGameEnd();
      },
      onGameComplete: async (winnerId: number) => {
        try {
          await tournamentStore.setMatchResult(match.id, winnerId);
          await this.handleGameEndAfterMatchResult();
        } catch (error) {
          console.error('Error handling game completion:', error);
          await this.handleGameEnd();
        }
      },
      onGameStateUpdate: async (gameState: GameState) => {
        await tournamentStore.updateGameState(gameId, gameState as unknown as Record<string, unknown>);
      }
    });

    setTimeout(() => {
      this.gameManager.startGame();
      this.render();
    }, TournamentDetailPageConstants.TIMING.GAME_START_DELAY);
  }

  private async handleGameEnd(): Promise<void> {
    this.notificationStore.info(TournamentDetailPageConstants.MESSAGES.GAME_ENDED);
    this.gameManager.destroy();
    await tournamentStore.endGame();
  }

  private async handleGameEndAfterMatchResult(): Promise<void> {
    this.notificationStore.info(TournamentDetailPageConstants.MESSAGES.GAME_ENDED);
    this.gameManager.destroy();
    await tournamentStore.endGame(true);
  }

  private handleConfirmEndGame(): void {
    const validation = this.gameManager.validateGameEnd();

    if (!validation.isValid) {
      this.notificationStore.error(validation.error || TournamentDetailPageConstants.MESSAGES.CANNOT_END_GAME);
      return;
    }

    this.showEndGameConfirmation();
  }

  private showEndGameConfirmation(): void {
    const scores = this.gameManager.getScores();
    const state = tournamentStore.getState();

    const modalOptions: EndGameModalOptions = {
      leftScore: scores.left,
      rightScore: scores.right,
      onConfirm: () => {
        const winnerId = this.gameManager.determineWinner();
        if (winnerId && state.currentMatch) {
          void tournamentStore.setMatchResult(state.currentMatch.id, winnerId);
        }
        void this.handleGameEnd();
      }
    };

    const modal = new EndGameModal(modalOptions);
    modal.render();
  }

  private async handleExitGame(): Promise<void> {
    this.gameManager.destroy();
    await tournamentStore.endGame();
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
    this.loadingView.destroy();
    this.errorView.destroy();
    this.gameLoadingView.destroy();

    // Unsubscribe from store
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }

    // Reset detail state when leaving page
    tournamentStore.resetDetailState();
  }
}
