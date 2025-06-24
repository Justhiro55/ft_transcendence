import { Button, Text, Modal, Section, Container } from '@shared/components/index.js';
import type { GameConfig } from '../types/index.js';
import {
  GameUIClassnames,
  GameModalClassnames,
  GameUIText,
  GameInputText
} from '../constants/index.js';

export class GameUI {
  private config: GameConfig;
  private gameContainer?: HTMLElement;
  private leftScoreElement?: HTMLElement;
  private rightScoreElement?: HTMLElement;
  private statusContainer?: HTMLElement;

  constructor(config: GameConfig) {
    this.config = config;
  }

  private getPlayerTextColorClass(color: string): string {
    return `text-${color}-600`;
  }

  createGameContainer(): HTMLElement {
    this.gameContainer = Container({
      className: GameUIClassnames.container,
      children: []
    });
    return this.gameContainer;
  }

  createGameTitle(): HTMLElement {
    return Text({
      as: 'h2',
      className: GameUIClassnames.title,
      children: GameUIText.title
    });
  }

  createPlayersDisplay(): HTMLElement {
    return Section({
      className: GameUIClassnames.playersDisplay,
      children: [
        Text({
          as: 'span',
          className: this.getPlayerTextColorClass(this.config.player1Color),
          children: this.config.player1Name
        }),
        Text({
          as: 'span',
          children: ` ${GameUIText.vs} `
        }),
        Text({
          as: 'span',
          className: this.getPlayerTextColorClass(this.config.player2Color),
          children: this.config.player2Name
        })
      ]
    });
  }

  createScoreDisplay(): HTMLElement {
    this.leftScoreElement = Text({
      as: 'div',
      className: this.getPlayerTextColorClass(this.config.player1Color),
      children: GameUIText.initialScore
    });

    const scoreSeparator = Text({
      as: 'div',
      children: GameUIText.separator
    });

    this.rightScoreElement = Text({
      as: 'div',
      className: this.getPlayerTextColorClass(this.config.player2Color),
      children: GameUIText.initialScore
    });

    return Section({
      className: GameUIClassnames.scoreDisplay,
      children: [this.leftScoreElement, scoreSeparator, this.rightScoreElement]
    });
  }

  createControlsInfo(): HTMLElement | null {
    if (!this.config.showControls) {
      return null;
    }

    const player1Info = Text({
      as: 'span',
      className: `${this.getPlayerTextColorClass(this.config.player1Color)} font-semibold`,
      children: this.config.player1Name
    });

    const player2Info = Text({
      as: 'span',
      className: `${this.getPlayerTextColorClass(this.config.player2Color)} font-semibold`,
      children: this.config.player2Name
    });

    const controlsTextContainer = Section({
      className: GameUIClassnames.controlsText,
      children: [
        player1Info,
        Text({ as: 'span', children: `: ${GameInputText.player1Description} | ` }),
        player2Info,
        Text({ as: 'span', children: `: ${GameInputText.player2Description}` })
      ]
    });

    const winningScoreText = Text({
      as: 'p',
      className: `${GameUIClassnames.controlsText} mt-1`,
      children: `First to ${this.config.winningScore} points wins!`
    });

    return Section({
      className: GameUIClassnames.controlsInfo,
      children: [controlsTextContainer, winningScoreText]
    });
  }

  createStatusContainer(): HTMLElement {
    this.statusContainer = Container({
      className: GameUIClassnames.statusContainer,
      children: []
    });
    return this.statusContainer;
  }

  createResetButton(onReset: () => void): HTMLElement | null {
    if (!this.config.showResetButton) {
      return null;
    }

    return Section({
      className: GameUIClassnames.buttonGroup,
      children: [
        Button({
          text: GameUIText.resetButton,
          className: GameUIClassnames.resetButton,
          onClick: () => {
            onReset();
            this.hideGameStatus();
          }
        })
      ]
    });
  }

  createGameEndModal(
    winnerName: string,
    leftScore: number,
    rightScore: number,
    onReturn: () => void | Promise<void>
  ): HTMLElement {
    const modalId = 'game-end-modal';

    const removeModal = async () => {
      const modal = document.getElementById(modalId);
      if (modal) {
        document.body.removeChild(modal);
      }
      await onReturn();
    };

    const winnerText = Text({
      as: 'p',
      className: GameModalClassnames.winnerText,
      children: `${winnerName}${GameUIText.winsSuffix}`
    });

    const scoreText = Text({
      as: 'p',
      className: GameModalClassnames.scoreText,
      children: `${GameUIText.finalScorePrefix}${leftScore} ${GameUIText.separator} ${rightScore}`
    });

    const returnButton = Button({
      text: GameUIText.returnButton,
      className: GameModalClassnames.button,
      onClick: () => void removeModal()
    });

    return Modal({
      title: GameUIText.gameComplete,
      id: modalId,
      contentClassName: GameModalClassnames.content,
      titleClassName: GameModalClassnames.title,
      children: [winnerText, scoreText, returnButton],
      onBackdropClick: () => void removeModal()
    });
  }

  updateScore(leftScore: number, rightScore: number): void {
    if (this.leftScoreElement) {
      this.leftScoreElement.textContent = String(leftScore);
    }
    if (this.rightScoreElement) {
      this.rightScoreElement.textContent = String(rightScore);
    }
  }

  private hideGameStatus(): void {
    if (this.statusContainer) {
      this.statusContainer.className = GameUIClassnames.statusContainer;
    }
  }
}
