import { Button } from '@shared/components/Button.js';
import type { GameConfig } from '../types/index.js';

export class GameUI {
  private config: GameConfig;

  constructor(config: GameConfig) {
    this.config = config;
  }

  createGameContainer(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'bg-white rounded-lg shadow-md p-6';
    return container;
  }

  createGameTitle(): HTMLElement {
    const gameTitle = document.createElement('h2');
    gameTitle.className = 'text-2xl font-bold mb-4';
    gameTitle.textContent = 'Pong Game';
    return gameTitle;
  }

  createPlayersDisplay(): HTMLElement {
    const playersTitle = document.createElement('div');
    playersTitle.className = 'flex justify-between items-center mb-4 text-lg font-semibold';

    const player1Element = document.createElement('div');
    player1Element.className = `text-${this.config.player1Color}-600`;
    player1Element.textContent = this.config.player1Name;

    const vsElement = document.createElement('div');
    vsElement.textContent = 'VS';

    const player2Element = document.createElement('div');
    player2Element.className = `text-${this.config.player2Color}-600`;
    player2Element.textContent = this.config.player2Name;

    playersTitle.appendChild(player1Element);
    playersTitle.appendChild(vsElement);
    playersTitle.appendChild(player2Element);

    return playersTitle;
  }

  createScoreDisplay(): HTMLElement {
    const scoreDisplay = document.createElement('div');
    scoreDisplay.className = 'flex justify-center gap-8 mb-4 text-2xl font-bold';

    const leftScoreElement = document.createElement('div');
    leftScoreElement.id = 'left-score';
    leftScoreElement.className = `text-${this.config.player1Color}-600`;
    leftScoreElement.textContent = '0';

    const scoreSeparator = document.createElement('div');
    scoreSeparator.textContent = '-';

    const rightScoreElement = document.createElement('div');
    rightScoreElement.id = 'right-score';
    rightScoreElement.className = `text-${this.config.player2Color}-600`;
    rightScoreElement.textContent = '0';

    scoreDisplay.appendChild(leftScoreElement);
    scoreDisplay.appendChild(scoreSeparator);
    scoreDisplay.appendChild(rightScoreElement);

    return scoreDisplay;
  }

  createControlsInfo(): HTMLElement | null {
    if (!this.config.showControls) {
      return null;
    }

    const controls = document.createElement('div');
    controls.className = 'mt-4 p-3 bg-gray-100 rounded-md text-center';
    controls.innerHTML = `
      <p class="text-gray-700">
        <span class="text-${this.config.player1Color}-600 font-semibold">${this.config.player1Name}</span>: W (up), S (down) |
        <span class="text-${this.config.player2Color}-600 font-semibold">${this.config.player2Name}</span>: Arrow Up, Arrow Down
      </p>
      <p class="text-gray-700 mt-1">First to ${this.config.winningScore} points wins!</p>
    `;
    return controls;
  }

  createStatusContainer(): HTMLElement {
    const statusContainer = document.createElement('div');
    statusContainer.id = 'game-status';
    statusContainer.className = 'mt-4 text-center text-xl font-bold hidden';
    return statusContainer;
  }

  createResetButton(onReset: () => void): HTMLElement | null {
    if (!this.config.showResetButton) {
      return null;
    }

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'mt-6 flex justify-center gap-4';

    const resetButton = Button({
      text: 'Reset Game',
      className: 'bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-md transition duration-200',
      onClick: () => {
        onReset();
        this.hideGameStatus();
      }
    });

    buttonGroup.appendChild(resetButton);
    return buttonGroup;
  }

  createGameEndModal(winnerName: string, leftScore: number, rightScore: number, onReturn: () => void): HTMLElement {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.id = 'game-end-modal';

    const modalContent = document.createElement('div');
    modalContent.className = 'bg-white rounded-lg p-8 max-w-md mx-4 text-center shadow-2xl';

    const title = document.createElement('h2');
    title.className = 'text-3xl font-bold mb-4 text-green-600';
    title.textContent = '🎉 Game Complete!';

    const winnerText = document.createElement('p');
    winnerText.className = 'text-xl mb-2';
    winnerText.textContent = `${winnerName} Wins!`;

    const scoreText = document.createElement('p');
    scoreText.className = 'text-lg text-gray-600 mb-6';
    scoreText.textContent = `Final Score: ${leftScore} - ${rightScore}`;

    const button = document.createElement('button');
    button.className = 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200';
    button.textContent = 'Return to Tournament';
    button.addEventListener('click', () => {
      document.body.removeChild(modal);
      onReturn();
    });

    modalContent.appendChild(title);
    modalContent.appendChild(winnerText);
    modalContent.appendChild(scoreText);
    modalContent.appendChild(button);
    modal.appendChild(modalContent);

    return modal;
  }

  updateScore(leftScore: number, rightScore: number): void {
    const leftScoreElement = document.getElementById('left-score');
    const rightScoreElement = document.getElementById('right-score');

    if (leftScoreElement) {
      leftScoreElement.textContent = String(leftScore);
    }
    if (rightScoreElement) {
      rightScoreElement.textContent = String(rightScore);
    }
  }

  private hideGameStatus(): void {
    const statusElement = document.getElementById('game-status');
    if (statusElement) {
      statusElement.className = 'mt-4 text-center text-xl font-bold hidden';
    }
  }
}
