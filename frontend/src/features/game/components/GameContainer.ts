import { PongGame } from './PongGame.js';
import { Button, Card, Section, Container } from '@shared/components/index.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';
import { GameContainerText, GameContainerClassnames, GameContainerConfig } from '../constants/index.js';

export class GameContainer {
  private pongGame: PongGame | null = null;
  private onExitGame: () => Promise<void>;
  private onConfirmEndGame: () => void;
  private notificationStore: NotificationStore;
  private updateButtonStateInterval: NodeJS.Timeout | null = null;

  constructor(handlers: {
    onExitGame: () => Promise<void>;
    onConfirmEndGame: () => void;
  }) {
    this.onExitGame = handlers.onExitGame;
    this.onConfirmEndGame = handlers.onConfirmEndGame;
    this.notificationStore = NotificationStore.getInstance();
  }

  setPongGame(pongGame: PongGame | null): void {
    this.pongGame = pongGame;
  }

  render(): HTMLElement {
    const backButton = Button({
      text: GameContainerText.exitButton,
      className: GameContainerClassnames.exitButton,
      onClick: () => void this.onExitGame()
    });

    const resetButton = Button({
      text: GameContainerText.resetButton,
      className: GameContainerClassnames.resetButton,
      onClick: () => {
        if (this.pongGame) {
          this.pongGame.resetGame(true);
          this.notificationStore.info(GameContainerText.resetNotification);

          // Focus on the game canvas for immediate keyboard control
          const canvas = document.querySelector('canvas');
          if (canvas) {
            canvas.focus();
          }
        }
      }
    });

    const endButton = Button({
      text: GameContainerText.endButton,
      className: GameContainerClassnames.endButton,
      onClick: () => {
        if (this.pongGame) {
          const scores = this.pongGame.getScores();
          if (scores.left === scores.right) {
            this.notificationStore.error(GameContainerText.tieErrorNotification);
            return;
          }
        }
        this.onConfirmEndGame();
      }
    });

    const gameControlsContainer = Section({
      className: GameContainerClassnames.controlsContainer,
      children: [resetButton, endButton]
    });

    const topButtonContainer = Section({
      className: GameContainerClassnames.topButtonContainer,
      children: [backButton, gameControlsContainer]
    });

    const updateEndButtonState = () => {
      if (this.pongGame) {
        const scores = this.pongGame.getScores();
        const isTied = scores.left === scores.right;

        endButton.disabled = isTied;
        if (isTied) {
          endButton.className = GameContainerClassnames.endButtonDisabled;
          endButton.title = GameContainerText.endButtonDisabledTitle;
        } else {
          endButton.className = GameContainerClassnames.endButton;
          endButton.title = GameContainerText.endButtonTitle;
        }
      }
    };

    if (this.updateButtonStateInterval !== null) {
      clearInterval(this.updateButtonStateInterval);
    }
    this.updateButtonStateInterval = setInterval(updateEndButtonState, GameContainerConfig.updateInterval);
    updateEndButtonState();

    if (!this.pongGame) {
      return Container({
        className: GameContainerClassnames.container,
        children: []
      });
    }

    const gameElement = Card({
      className: GameContainerClassnames.gameCard,
      content: this.pongGame.render()
    });

    return Container({
      className: GameContainerClassnames.container,
      children: [topButtonContainer, gameElement]
    });
  }

  destroy(): void {
    if (this.updateButtonStateInterval !== null) {
      clearInterval(this.updateButtonStateInterval);
      this.updateButtonStateInterval = null;
    }

    if (this.pongGame) {
      this.pongGame.destroy();
      this.pongGame = null;
    }
  }
}
