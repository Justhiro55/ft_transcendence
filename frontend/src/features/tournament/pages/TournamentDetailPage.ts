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
import { TournamentDetailPageConstants } from '../constants/TournamentDetailPage.constants.js';
import type { TournamentMatch, Player, TournamentState } from '../types/index.js';
import type { GameState } from '@features/game/types/index.js';
import { BasePage } from '@app/pages/BasePage.js';

export class TournamentDetailPage extends BasePage {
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
    super();
    this.tournamentId = params?.id ? parseInt(params.id) : TournamentDetailPageConstants.defaultValues.tournamentId;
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

  mount(target: HTMLElement): void {
    if (!this.element) {
      this.element = this.createPageElement();
    }
    target.appendChild(this.element);
    this.setupStoreSubscription();
    void tournamentStore.loadTournament(this.tournamentId);
  }

  unmount(): void {
    this.gameManager.destroy();
    if (this.gameContainer) this.gameContainer.destroy();
    if (this.tournamentSidebar) this.tournamentSidebar.destroy();
    if (this.tournamentMatches) this.tournamentMatches.destroy();
    this.loadingView.destroy();
    this.errorView.destroy();
    this.gameLoadingView.destroy();
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    tournamentStore.resetDetailState();
    this.element?.remove();
    this.element = null;
  }

  private setupStoreSubscription(): void {
    this.unsubscribe = tournamentStore.subscribe((state: TournamentState) => {
      this.update(state);
    });
  }

  update(state: TournamentState): void {
    if (!this.element) return;

    if (state.loading) {
      this.element.innerHTML = '';
      this.element.appendChild(this.loadingView.render());
      return;
    }

    if (state.error || !state.tournament) {
      this.element.innerHTML = '';
      this.element.appendChild(this.errorView.render(state.error || TournamentDetailPageConstants.messages.tournamentNotFound));
      return;
    }

    const newElement = this.createPageElement(state);
    this.element.replaceWith(newElement);
    this.element = newElement;
  }

  private createPageElement(state?: TournamentState): HTMLElement {
    const pageContainer = document.createElement('div');
    pageContainer.className = TournamentDetailPageConstants.cssClasses.container;

    if (!state) {
      pageContainer.appendChild(this.loadingView.render());
      return pageContainer;
    }

    pageContainer.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = TournamentDetailPageConstants.cssClasses.main;

    if (state.isGameActive) {
      this.renderGameView(main);
    } else {
      this.renderTournamentView(main, state);
    }

    pageContainer.appendChild(main);
    pageContainer.appendChild(this.footer.render());

    return pageContainer;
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

    // サイドバーに招待ボタンを移動したため、元の招待ボタンUIは削除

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
      className: TournamentDetailPageConstants.cssClasses.rightContent,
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

    button.textContent = TournamentDetailPageConstants.messages.buttonStarting;
    button.disabled = true;

    try {
      const gameId = await this.tournamentService.createGameForMatch(state.tournament.id, match.id);

      if (!gameId) {
        this.notificationStore.error(TournamentDetailPageConstants.messages.failedCreateGame);
        return;
      }

      this.handleJoinGame(gameId, match);
    } catch (error: unknown) {
      console.error('Error creating/starting game:', error);
      this.notificationStore.error(TournamentDetailPageConstants.messages.failedStartGame);
    } finally {
      button.textContent = TournamentDetailPageConstants.messages.buttonStartGame;
      button.disabled = false;
    }
  }

  private handleJoinGame(gameId: string, match: TournamentMatch): void {
    tournamentStore.startGame(gameId, match);

    this.gameManager.createGame(match, gameId, {
      onGameEnd: async (_winnerId: number) => {
        //try {
        //  await tournamentStore.setMatchResult(match.id, winnerId);
        //} catch (error) {
        //  console.error('Error recording match result:', error);
        //} finally {
          await this.handleGameEnd();
        //}
      },
      onGameStateUpdate: async (gameState: GameState) => {
        await tournamentStore.updateGameState(gameId, gameState);
      }
    });

    setTimeout(() => {
      this.gameManager.startGame();
      this.update(tournamentStore.getState());
    }, TournamentDetailPageConstants.timing.gameStartDelay);
  }

  private async handleGameEnd(): Promise<void> {
    this.notificationStore.info(TournamentDetailPageConstants.messages.gameEnded);
    this.gameManager.destroy();
    await tournamentStore.endGame();
    this.update(tournamentStore.getState());
  }

  private handleConfirmEndGame(): void {
    const validation = this.gameManager.validateGameEnd();

    if (!validation.isValid) {
      this.notificationStore.error(validation.error || TournamentDetailPageConstants.messages.cannotEndGame);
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
          void tournamentStore.setMatchResult(state.currentMatch.id, winnerId).then(() => {
            void this.handleGameEnd();
          });
        } else {
          void this.handleGameEnd();
        }
      }
    };

    const modal = new EndGameModal(modalOptions);
    modal.render();
  }

  private async handleExitGame(): Promise<void> {
    this.gameManager.destroy();
    await tournamentStore.endGame();
    this.update(tournamentStore.getState());
  }

  private handleNavigateBack = (): void => {
    interface CustomWindow extends Window {
      router?: { navigate: (path: string) => void };
    }
    (window as CustomWindow).router?.navigate('/tournaments');
  };
}
