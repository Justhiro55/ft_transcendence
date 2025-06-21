import { Button } from '@shared/components/Button.js';

interface PongGameConfig {
  player1Name: string;
  player2Name: string;
  player1Color: string;
  player2Color: string;
  winningScore: number;
  initialPlayer1Score?: number;
  initialPlayer2Score?: number;
  player1Id?: number;
  player2Id?: number;
  onScoreChange?: (leftScore: number, rightScore: number) => void;
  onGameEnd?: (leftScore: number, rightScore: number) => void;
  showControls?: boolean;
  showResetButton?: boolean;
  gameId?: string;
  onGameStateUpdate?: (gameState: GameState) => Promise<void>;
  onGameScoreUpdate?: (playerId: number, newScore: number) => Promise<void>;
  onGameComplete?: (winnerId: number) => Promise<void>;
}

export interface GameState extends Record<string, unknown> {
  players: Array<{ id: number; score: number }>;
  ball: {
    x: number;
    y: number;
    velocityX: number;
    velocityY: number;
  };
  lastUpdate: string;
}

export class PongGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animationId: number | null = null;

  private paddleHeight = 100;
  private paddleWidth = 10;
  private ballRadius = 10;
  private paddleSpeed = 400;

  private leftPaddleY = 0;
  private rightPaddleY = 0;
  private ballX = 0;
  private ballY = 0;
  private ballSpeedX = 250;
  private ballSpeedY = 250;

  private leftScore = 0;
  private rightScore = 0;

  private gameActive = false;
  private gameStarted = false;
  private lastUpdateTime: number = 0;

  private keysPressed: Record<string, boolean> = {};
  private boundKeyDown = this.handleKeyDown.bind(this);
  private boundKeyUp = this.handleKeyUp.bind(this);

  constructor(private config: PongGameConfig) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 800;
    this.canvas.height = 500;
    this.canvas.className = 'border border-gray-300 bg-black mx-auto block';

    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas context not available');
    }
    this.ctx = context;

    this.setupEventListeners();
    this.initializeGame();
  }

  render(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'bg-white rounded-lg shadow-md p-6';

    const gameTitle = document.createElement('h2');
    gameTitle.className = 'text-2xl font-bold mb-4';
    gameTitle.textContent = 'Pong Game';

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

    container.appendChild(gameTitle);
    container.appendChild(playersTitle);
    container.appendChild(scoreDisplay);
    container.appendChild(this.canvas);

    if (this.config.showControls) {
      const controls = document.createElement('div');
      controls.className = 'mt-4 p-3 bg-gray-100 rounded-md text-center';
      controls.innerHTML = `
        <p class="text-gray-700">
          <span class="text-${this.config.player1Color}-600 font-semibold">${this.config.player1Name}</span>: W (up), S (down) |
          <span class="text-${this.config.player2Color}-600 font-semibold">${this.config.player2Name}</span>: Arrow Up, Arrow Down
        </p>
        <p class="text-gray-700 mt-1">First to ${this.config.winningScore} points wins!</p>
      `;
      container.appendChild(controls);
    }

    const statusContainer = document.createElement('div');
    statusContainer.id = 'game-status';
    statusContainer.className = 'mt-4 text-center text-xl font-bold hidden';

    container.appendChild(statusContainer);

    if (this.config.showResetButton) {
      const buttonGroup = document.createElement('div');
      buttonGroup.className = 'mt-6 flex justify-center gap-4';

      const resetButton = Button({
        text: 'Reset Game',
        className: 'bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-md transition duration-200',
        onClick: () => {
          this.resetGame();
          this.startGame();

          const statusElement = document.getElementById('game-status');
          if (statusElement) {
            statusElement.className = 'mt-4 text-center text-xl font-bold hidden';
          }

          void (async () => {
            try {
              await this.syncGameStateToBackend();
            } catch (error) {
              console.error('Failed to sync reset state to backend:', error);
            }
          })();
        }
      });

      buttonGroup.appendChild(resetButton);
      container.appendChild(buttonGroup);
    }

    return container;
  }

  private setupEventListeners(): void {
    document.removeEventListener('keydown', this.boundKeyDown);
    document.removeEventListener('keyup', this.boundKeyUp);

    document.addEventListener('keydown', this.boundKeyDown);
    document.addEventListener('keyup', this.boundKeyUp);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
    }

    if (e.key === 'Enter' && !this.gameStarted && this.gameActive) {
      this.gameStarted = true;
      this.gameLoop();
    }

    this.keysPressed[e.key] = true;
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysPressed[e.key] = false;
  }

    startGame(): void {
    if (this.config.initialPlayer1Score !== undefined && this.config.initialPlayer2Score !== undefined) {
      this.updateScore();
      this.gameActive = true;
      this.gameStarted = false;
      this.lastUpdateTime = performance.now();
      this.draw();
    } else {
      this.resetGame();
      this.gameActive = true;
      this.gameStarted = false;
      this.lastUpdateTime = performance.now();
      this.draw();
    }
  }

  private initializeGame(): void {
    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    this.leftPaddleY = canvasHeight / 2 - this.paddleHeight / 2;
    this.rightPaddleY = canvasHeight / 2 - this.paddleHeight / 2;

    this.ballX = canvasWidth / 2;
    this.ballY = canvasHeight / 2;

    this.ballSpeedX = 250;
    this.ballSpeedY = 250;

    this.leftScore = this.config.initialPlayer1Score !== undefined ? this.config.initialPlayer1Score : 0;
    this.rightScore = this.config.initialPlayer2Score !== undefined ? this.config.initialPlayer2Score : 0;

    this.updateScore();
  }

  public resetGame(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    this.leftPaddleY = canvasHeight / 2 - this.paddleHeight / 2;
    this.rightPaddleY = canvasHeight / 2 - this.paddleHeight / 2;

    this.ballX = canvasWidth / 2;
    this.ballY = canvasHeight / 2;

    this.ballSpeedX = 250;
    this.ballSpeedY = 250;

    this.leftScore = 0;
    this.rightScore = 0;

    this.updateScore();
    void this.syncGameStateToBackend();
  }

  private gameLoop(): void {
    if (!this.gameActive) return;

    this.update();
    this.draw();
    this.animationId = requestAnimationFrame(this.gameLoop.bind(this));
  }

  private update(): void {
    const currentTime = performance.now();
    let deltaTime = (currentTime - this.lastUpdateTime) / 1000;
    this.lastUpdateTime = currentTime;

    if (deltaTime > 0.1) {
        deltaTime = 0.1;
    }

    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    const paddleMovement = this.paddleSpeed * deltaTime;
    if (this.keysPressed['w'] || this.keysPressed['W']) {
      this.leftPaddleY = Math.max(0, this.leftPaddleY - paddleMovement);
    }
    if (this.keysPressed['s'] || this.keysPressed['S']) {
      this.leftPaddleY = Math.min(canvasHeight - this.paddleHeight, this.leftPaddleY + paddleMovement);
    }

    if (this.keysPressed['ArrowUp']) {
      this.rightPaddleY = Math.max(0, this.rightPaddleY - paddleMovement);
    }
    if (this.keysPressed['ArrowDown']) {
      this.rightPaddleY = Math.min(canvasHeight - this.paddleHeight, this.rightPaddleY + paddleMovement);
    }

    if (!this.gameStarted) return;

    const previousBallX = this.ballX;
    const previousBallY = this.ballY;

    this.ballX += this.ballSpeedX * deltaTime;
    this.ballY += this.ballSpeedY * deltaTime;

    if (this.ballY - this.ballRadius < 0) {
      this.ballY = this.ballRadius;
      this.ballSpeedY = -this.ballSpeedY;
    } else if (this.ballY + this.ballRadius > canvasHeight) {
      this.ballY = canvasHeight - this.ballRadius;
      this.ballSpeedY = -this.ballSpeedY;
    }

    if ((this.ballX - this.ballRadius <= this.paddleWidth && previousBallX - this.ballRadius > this.paddleWidth) &&
        ((this.ballY >= this.leftPaddleY && this.ballY <= this.leftPaddleY + this.paddleHeight) ||
         (previousBallY >= this.leftPaddleY && previousBallY <= this.leftPaddleY + this.paddleHeight) ||
         (this.ballY < this.leftPaddleY && previousBallY > this.leftPaddleY + this.paddleHeight) ||
         (this.ballY > this.leftPaddleY + this.paddleHeight && previousBallY < this.leftPaddleY))) {
      this.ballX = this.paddleWidth + this.ballRadius;
      this.ballSpeedX = Math.abs(this.ballSpeedX);
    }

    if ((this.ballX + this.ballRadius >= canvasWidth - this.paddleWidth && previousBallX + this.ballRadius < canvasWidth - this.paddleWidth) &&
        ((this.ballY >= this.rightPaddleY && this.ballY <= this.rightPaddleY + this.paddleHeight) ||
         (previousBallY >= this.rightPaddleY && previousBallY <= this.rightPaddleY + this.paddleHeight) ||
         (this.ballY < this.rightPaddleY && previousBallY > this.rightPaddleY + this.paddleHeight) ||
         (this.ballY > this.rightPaddleY + this.paddleHeight && previousBallY < this.rightPaddleY))) {
      this.ballX = canvasWidth - this.paddleWidth - this.ballRadius;
      this.ballSpeedX = -Math.abs(this.ballSpeedX);
    }

    if (this.ballX < 0) {
      this.rightScore = Number(this.rightScore) + 1;
      this.resetBall();
      this.gameStarted = false;
      this.updateScore();
      void this.handleScoreUpdate(this.config.player2Id, this.rightScore);
    } else if (this.ballX > canvasWidth) {
      this.leftScore = Number(this.leftScore) + 1;
      this.resetBall();
      this.gameStarted = false;
      this.updateScore();
      void this.handleScoreUpdate(this.config.player1Id, this.leftScore);
    }
  }

  private async handleScoreUpdate(playerId?: number, newScore?: number): Promise<void> {
    try {
      const numericScore = Number(newScore);
      await this.syncScoreToBackend(playerId, numericScore);
      await this.syncGameStateToBackend();
      this.checkWinCondition();
    } catch (error) {
      console.error('Failed to handle score update:', error);
    }
  }

  private checkWinCondition(): void {
    const leftScoreNum = Number(this.leftScore);
    const rightScoreNum = Number(this.rightScore);

    if (leftScoreNum >= this.config.winningScore || rightScoreNum >= this.config.winningScore) {
      this.gameActive = false;
      if (this.animationId !== null) {
        cancelAnimationFrame(this.animationId);
        this.animationId = null;
      }

      const winnerId = leftScoreNum > rightScoreNum ?
        (this.config.player1Id || 0) :
        (this.config.player2Id || 0);

      const winnerName = leftScoreNum > rightScoreNum ? this.config.player1Name : this.config.player2Name;

      this.showGameEndModal(winnerName);
      void this.notifyGameComplete(winnerId);
    }
  }

  private resetBall(): void {
    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    this.ballX = canvasWidth / 2;
    this.ballY = canvasHeight / 2;

    const baseSpeed = 250;
    this.ballSpeedX = (Math.random() > 0.5 ? 1 : -1) * baseSpeed;
    this.ballSpeedY = (Math.random() > 0.5 ? 1 : -1) * baseSpeed;
  }

  private updateScore(): void {
    const leftScoreElement = document.getElementById('left-score');
    const rightScoreElement = document.getElementById('right-score');

    const leftScoreNum = Number(this.leftScore);
    const rightScoreNum = Number(this.rightScore);

    if (leftScoreElement) {
      leftScoreElement.textContent = String(leftScoreNum);
    }

    if (rightScoreElement) {
      rightScoreElement.textContent = String(rightScoreNum);
    }

    if (this.config.onScoreChange) {
      void this.config.onScoreChange(leftScoreNum, rightScoreNum);
    }
  }

  private draw(): void {
    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    this.ctx.fillStyle = 'black';
    this.ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    this.ctx.beginPath();
    this.ctx.setLineDash([10, 15]);
    this.ctx.moveTo(canvasWidth / 2, 0);
    this.ctx.lineTo(canvasWidth / 2, canvasHeight);
    this.ctx.strokeStyle = 'white';
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    this.ctx.fillStyle = this.config.player1Color === 'red' ? 'red' : 'white';
    this.ctx.fillRect(0, this.leftPaddleY, this.paddleWidth, this.paddleHeight);

    this.ctx.fillStyle = this.config.player2Color === 'blue' ? 'blue' : 'white';
    this.ctx.fillRect(canvasWidth - this.paddleWidth, this.rightPaddleY, this.paddleWidth, this.paddleHeight);

    this.ctx.beginPath();
    this.ctx.arc(this.ballX, this.ballY, this.ballRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = 'white';
    this.ctx.fill();
    this.ctx.closePath();

    if (!this.gameStarted && this.gameActive) {
      this.ctx.fillStyle = 'white';
      this.ctx.font = 'bold 24px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('Press Enter to Start', canvasWidth / 2, canvasHeight / 2 - 50);
    }
  }

  private async syncScoreToBackend(playerId?: number, newScore?: number): Promise<void> {
    if (!this.config.gameId || !playerId || !this.config.onGameScoreUpdate) {
      return;
    }

    try {
      await this.config.onGameScoreUpdate(playerId, newScore || 0);
    } catch (error) {
      console.error('Failed to sync score to backend:', error);
    }
  }

  private async syncGameStateToBackend(): Promise<void> {
    if (!this.config.gameId || !this.config.onGameStateUpdate) {
      return;
    }

    const leftScoreNum = Number(this.leftScore);
    const rightScoreNum = Number(this.rightScore);

    const gameState = {
      players: [
        { id: this.config.player1Id || 0, score: leftScoreNum },
        { id: this.config.player2Id || 0, score: rightScoreNum }
      ],
      ball: {
        x: this.ballX,
        y: this.ballY,
        velocityX: this.ballSpeedX,
        velocityY: this.ballSpeedY
      },
      lastUpdate: new Date().toISOString()
    };

    try {
      await this.config.onGameStateUpdate(gameState);
    } catch (error) {
      console.error('Failed to sync game state to backend:', error);
    }
  }

  private showGameEndModal(winnerName: string): void {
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
    scoreText.textContent = `Final Score: ${Number(this.leftScore)} - ${Number(this.rightScore)}`;

    const button = document.createElement('button');
    button.className = 'bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition duration-200';
    button.textContent = 'Return to Tournament';
    button.addEventListener('click', () => {
      document.body.removeChild(modal);
      if (this.config.onGameEnd) {
        this.config.onGameEnd(this.leftScore, this.rightScore);
      }
    });

    modalContent.appendChild(title);
    modalContent.appendChild(winnerText);
    modalContent.appendChild(scoreText);
    modalContent.appendChild(button);
    modal.appendChild(modalContent);

    document.body.appendChild(modal);
  }

  private async notifyGameComplete(winnerId: number): Promise<void> {
    if (!this.config.gameId || !this.config.onGameComplete) {
      return;
    }

    try {
      await this.config.onGameComplete(winnerId);
    } catch (error) {
      console.error('Failed to notify game completion:', error);
    }
  }

  getScores(): { left: number; right: number } {
    return { left: this.leftScore, right: this.rightScore };
  }

  destroy(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
    }

    document.removeEventListener('keydown', this.boundKeyDown);
    document.removeEventListener('keyup', this.boundKeyUp);
  }

  public setScores(player1Score: number, player2Score: number): void {
    this.leftScore = Number(player1Score);
    this.rightScore = Number(player2Score);
    this.updateScore();
  }

  public getPlayer1Id(): number | undefined {
    return this.config.player1Id;
  }

  public getPlayer2Id(): number | undefined {
    return this.config.player2Id;
  }
}
