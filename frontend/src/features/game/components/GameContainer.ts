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

    const topButtonContainer = Section({
      className: GameContainerClassnames.topButtonContainer,
      children: [backButton]
    });

    if (this.updateButtonStateInterval !== null) {
      clearInterval(this.updateButtonStateInterval);
    }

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
