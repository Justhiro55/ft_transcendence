import { PongGame } from './PongGame.js';
import { Button } from './ui/Button.js';
import { Card } from './ui/Card.js';
import { Section } from './ui/Section.js';

export class GameContainer {
  private pongGame: PongGame | null = null;
  private onExitGame: () => Promise<void>;
  private onConfirmEndGame: () => void;
  private showToast: (message: string, type: 'success' | 'error' | 'info') => void;

  constructor(handlers: {
    onExitGame: () => Promise<void>;
    onConfirmEndGame: () => void;
    showToast: (message: string, type: 'success' | 'error' | 'info') => void;
  }) {
    this.onExitGame = handlers.onExitGame;
    this.onConfirmEndGame = handlers.onConfirmEndGame;
    this.showToast = handlers.showToast;
  }

  setPongGame(pongGame: PongGame | null): void {
    this.pongGame = pongGame;
  }

  render(): HTMLElement {
    const gameContainer = document.createElement('div');
    gameContainer.className = 'flex-1 flex flex-col items-center justify-center p-4';

    if (this.pongGame) {
      const backButton = Button({
        text: '← Exit Game',
        className: 'bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md font-bold transition duration-200',
        onClick: () => void this.onExitGame()
      });

      const resetButton = Button({
        text: '🔄 Reset Game',
        className: 'bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-md font-bold transition duration-200',
        onClick: () => {
          if (this.pongGame) {
            this.pongGame.resetGame();
            this.pongGame.startGame();
            this.showToast('Game reset to 0-0!', 'info');
          }
        }
      });

      const endButton = Button({
        text: '🏁 End Game',
        className: 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-bold transition duration-200',
        onClick: () => {
          if (this.pongGame) {
            const scores = this.pongGame.getScores();
            if (scores.left === scores.right) {
              this.showToast('Cannot end game with a tie score! Continue playing to determine a winner.', 'error');
              return;
            }
          }
          this.onConfirmEndGame();
        }
      });

      const gameControlsContainer = Section({
        className: 'flex gap-2',
        children: [resetButton, endButton]
      });

      const topButtonContainer = Section({
        className: 'w-full max-w-4xl flex justify-between items-center mb-4',
        children: [backButton, gameControlsContainer]
      });

      const updateEndButtonState = () => {
        if (this.pongGame) {
          const scores = this.pongGame.getScores();
          const isTied = scores.left === scores.right;

          endButton.disabled = isTied;
          if (isTied) {
            endButton.className = 'bg-gray-400 text-gray-600 px-4 py-2 rounded-md font-bold cursor-not-allowed';
            endButton.title = 'Cannot end game with a tie score';
          } else {
            endButton.className = 'bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-bold transition duration-200';
            endButton.title = 'End game with current scores';
          }
        }
      };
      setInterval(updateEndButtonState, 1000);
      updateEndButtonState();

      gameContainer.appendChild(topButtonContainer);

      const gameElement = Card({
        className: 'w-full max-w-4xl',
        content: this.pongGame.render()
      });
      gameContainer.appendChild(gameElement);
    }

    return gameContainer;
  }

  destroy(): void {
    if (this.pongGame) {
      this.pongGame.destroy();
      this.pongGame = null;
    }
  }
}
