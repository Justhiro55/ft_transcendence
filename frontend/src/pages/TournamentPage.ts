import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { Tournament } from '../components/Tournament';

interface Player {
  id: string;
  alias: string;
}

export class TournamentPage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
  private tournament: Tournament;
  private gameContainer: HTMLElement;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private animationId: number | null = null;

  private paddleHeight = 100;
  private paddleWidth = 10;
  private ballRadius = 10;
  private paddleSpeed = 8;

  private leftPaddleY = 0;
  private rightPaddleY = 0;
  private ballX = 0;
  private ballY = 0;
  private ballSpeedX = 5;
  private ballSpeedY = 5;

  private leftScore = 0;
  private rightScore = 0;

  private gameActive = false;
  private winningScore = 5;

  private currentPlayer1: Player | null = null;
  private currentPlayer2: Player | null = null;

  private keysPressed: Record<string, boolean> = {};

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();
    this.tournament = new Tournament(this.startGame.bind(this));

    this.gameContainer = document.createElement('div');
    this.gameContainer.className = 'hidden';
  }

  private startGame(player1: Player, player2: Player): void {
    this.currentPlayer1 = player1;
    this.currentPlayer2 = player2;

    this.gameContainer.className = 'bg-white rounded-lg shadow-md p-6 mb-6';
    this.resetGame();
    this.updateScore();
    this.gameActive = true;
    this.gameLoop();

    this.gameContainer.scrollIntoView({ behavior: 'smooth' });
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow container mx-auto px-4 py-8';

    const pageTitle = document.createElement('h1');
    pageTitle.className = 'text-3xl font-bold mb-6';
    pageTitle.textContent = 'Pong Tournament';

    main.appendChild(pageTitle);
    main.appendChild(this.tournament.render());

    this.renderGameContainer();
    main.appendChild(this.gameContainer);

    this.element.appendChild(main);

    this.element.appendChild(this.footer.render());

    this.setupEventListeners();

    return this.element;
  }

  private renderGameContainer(): void {
    this.gameContainer.innerHTML = '';

    const gameTitle = document.createElement('h2');
    gameTitle.className = 'text-2xl font-bold mb-4';
    gameTitle.textContent = 'Pong Game';

    const playersTitle = document.createElement('div');
    playersTitle.className =
      'flex justify-between items-center mb-4 text-lg font-semibold';

    const player1Element = document.createElement('div');
    player1Element.className = 'text-red-600';
    player1Element.textContent = this.currentPlayer1?.alias || 'Player 1';

    const vsElement = document.createElement('div');
    vsElement.textContent = 'VS';

    const player2Element = document.createElement('div');
    player2Element.className = 'text-blue-600';
    player2Element.textContent = this.currentPlayer2?.alias || 'Player 2';

    playersTitle.appendChild(player1Element);
    playersTitle.appendChild(vsElement);
    playersTitle.appendChild(player2Element);

    const scoreDisplay = document.createElement('div');
    scoreDisplay.className =
      'flex justify-center gap-8 mb-4 text-2xl font-bold';

    const leftScoreElement = document.createElement('div');
    leftScoreElement.id = 'left-score';
    leftScoreElement.className = 'text-red-600';
    leftScoreElement.textContent = '0';

    const scoreSeparator = document.createElement('div');
    scoreSeparator.textContent = '-';

    const rightScoreElement = document.createElement('div');
    rightScoreElement.id = 'right-score';
    rightScoreElement.className = 'text-blue-600';
    rightScoreElement.textContent = '0';

    scoreDisplay.appendChild(leftScoreElement);
    scoreDisplay.appendChild(scoreSeparator);
    scoreDisplay.appendChild(rightScoreElement);

    this.canvas = document.createElement('canvas');
    this.canvas.width = 800;
    this.canvas.height = 500;
    this.canvas.className = 'border border-gray-300 bg-black mx-auto block';

    const controls = document.createElement('div');
    controls.className = 'mt-4 p-3 bg-gray-100 rounded-md text-center';
    controls.innerHTML = `
      <p class="text-gray-700">
        <span class="text-red-600 font-semibold">${this.currentPlayer1?.alias || 'Player 1'}</span>: W (up), S (down) |
        <span class="text-blue-600 font-semibold">${this.currentPlayer2?.alias || 'Player 2'}</span>: Arrow Up, Arrow Down
      </p>
      <p class="text-gray-700 mt-1">First to ${this.winningScore} points wins the match!</p>
    `;

    const statusContainer = document.createElement('div');
    statusContainer.id = 'game-status';
    statusContainer.className = 'mt-4 text-center text-xl font-bold hidden';

    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'mt-6 flex justify-center gap-4';

    const resetButton = document.createElement('button');
    resetButton.className =
      'bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    resetButton.textContent = 'Reset Game';
    resetButton.addEventListener('click', () => {
      this.resetGame();
      this.gameActive = true;
      this.gameLoop();

      const statusElement = document.getElementById('game-status');
      if (statusElement) {
        statusElement.className = 'mt-4 text-center text-xl font-bold hidden';
      }
    });

    const endMatchButton = document.createElement('button');
    endMatchButton.className =
      'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    endMatchButton.textContent = 'End Match';
    endMatchButton.addEventListener('click', () => {
      if (this.animationId !== null) {
        cancelAnimationFrame(this.animationId);
        this.animationId = null;
      }

      this.gameActive = false;
      this.tournament.updateMatchResult(this.leftScore, this.rightScore);
      this.gameContainer.className = 'hidden';
    });

    buttonGroup.appendChild(resetButton);
    buttonGroup.appendChild(endMatchButton);

    this.gameContainer.appendChild(gameTitle);
    this.gameContainer.appendChild(playersTitle);
    this.gameContainer.appendChild(scoreDisplay);
    this.gameContainer.appendChild(this.canvas);
    this.gameContainer.appendChild(controls);
    this.gameContainer.appendChild(statusContainer);
    this.gameContainer.appendChild(buttonGroup);

    this.ctx = this.canvas.getContext('2d');
    this.resetGame();
    this.draw();
  }

  private setupEventListeners(): void {
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    this.keysPressed[e.key] = true;
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysPressed[e.key] = false;
  }

  private resetGame(): void {
    if (!this.canvas) return;

    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    this.leftPaddleY = canvasHeight / 2 - this.paddleHeight / 2;
    this.rightPaddleY = canvasHeight / 2 - this.paddleHeight / 2;

    this.ballX = canvasWidth / 2;
    this.ballY = canvasHeight / 2;

    this.ballSpeedX = (Math.random() > 0.5 ? 1 : -1) * 5;
    this.ballSpeedY = (Math.random() > 0.5 ? 1 : -1) * 5;

    this.leftScore = 0;
    this.rightScore = 0;

    this.updateScore();
  }

  private gameLoop(): void {
    if (!this.gameActive) return;

    this.update();
    this.draw();
    this.animationId = requestAnimationFrame(this.gameLoop.bind(this));
  }

  private update(): void {
    if (!this.canvas || !this.gameActive) return;

    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    if (this.keysPressed['w'] || this.keysPressed['W']) {
      this.leftPaddleY = Math.max(0, this.leftPaddleY - this.paddleSpeed);
    }
    if (this.keysPressed['s'] || this.keysPressed['S']) {
      this.leftPaddleY = Math.min(
        canvasHeight - this.paddleHeight,
        this.leftPaddleY + this.paddleSpeed
      );
    }

    if (this.keysPressed['ArrowUp']) {
      this.rightPaddleY = Math.max(0, this.rightPaddleY - this.paddleSpeed);
    }
    if (this.keysPressed['ArrowDown']) {
      this.rightPaddleY = Math.min(
        canvasHeight - this.paddleHeight,
        this.rightPaddleY + this.paddleSpeed
      );
    }

    this.ballX += this.ballSpeedX;
    this.ballY += this.ballSpeedY;

    if (
      this.ballY - this.ballRadius < 0 ||
      this.ballY + this.ballRadius > canvasHeight
    ) {
      this.ballSpeedY = -this.ballSpeedY;
    }

    if (
      this.ballX - this.ballRadius < this.paddleWidth &&
      this.ballY > this.leftPaddleY &&
      this.ballY < this.leftPaddleY + this.paddleHeight
    ) {
      this.ballSpeedX = -this.ballSpeedX;
      this.adjustBallSpeed();
    }

    if (
      this.ballX + this.ballRadius > canvasWidth - this.paddleWidth &&
      this.ballY > this.rightPaddleY &&
      this.ballY < this.rightPaddleY + this.paddleHeight
    ) {
      this.ballSpeedX = -this.ballSpeedX;
      this.adjustBallSpeed();
    }

    if (this.ballX < 0) {
      this.rightScore++;
      this.resetBall();
      this.updateScore();
      this.checkWinCondition();
    } else if (this.ballX > canvasWidth) {
      this.leftScore++;
      this.resetBall();
      this.updateScore();
      this.checkWinCondition();
    }
  }

  private checkWinCondition(): void {
    if (
      this.leftScore >= this.winningScore ||
      this.rightScore >= this.winningScore
    ) {
      this.gameActive = false;
      if (this.animationId !== null) {
        cancelAnimationFrame(this.animationId);
        this.animationId = null;
      }

      const statusElement = document.getElementById('game-status');
      if (statusElement) {
        statusElement.className = 'mt-4 text-center text-xl font-bold';
        if (this.leftScore > this.rightScore) {
          statusElement.textContent = `${this.currentPlayer1?.alias || 'Player 1'} Wins!`;
          statusElement.className += ' text-red-600';
        } else {
          statusElement.textContent = `${this.currentPlayer2?.alias || 'Player 2'} Wins!`;
          statusElement.className += ' text-blue-600';
        }
      }
    }
  }

  private adjustBallSpeed(): void {
    const speedIncrease = 0.2;

    this.ballSpeedX =
      this.ballSpeedX > 0
        ? Math.min(this.ballSpeedX + speedIncrease, 15)
        : Math.max(this.ballSpeedX - speedIncrease, -15);

    this.ballSpeedY =
      this.ballSpeedY > 0
        ? Math.min(this.ballSpeedY + speedIncrease, 15)
        : Math.max(this.ballSpeedY - speedIncrease, -15);
  }

  private resetBall(): void {
    if (!this.canvas) return;

    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    this.ballX = canvasWidth / 2;
    this.ballY = canvasHeight / 2;

    this.ballSpeedX = (Math.random() > 0.5 ? 1 : -1) * 5;
    this.ballSpeedY = (Math.random() > 0.5 ? 1 : -1) * 5;
  }

  private updateScore(): void {
    const leftScoreElement = document.getElementById('left-score');
    const rightScoreElement = document.getElementById('right-score');

    if (leftScoreElement) {
      leftScoreElement.textContent = String(this.leftScore);
    }

    if (rightScoreElement) {
      rightScoreElement.textContent = String(this.rightScore);
    }
  }

  private draw(): void {
    if (!this.ctx || !this.canvas) return;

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

    this.ctx.fillStyle = 'red';
    this.ctx.fillRect(0, this.leftPaddleY, this.paddleWidth, this.paddleHeight);

    this.ctx.fillStyle = 'blue';
    this.ctx.fillRect(
      canvasWidth - this.paddleWidth,
      this.rightPaddleY,
      this.paddleWidth,
      this.paddleHeight
    );

    this.ctx.beginPath();
    this.ctx.arc(this.ballX, this.ballY, this.ballRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = 'white';
    this.ctx.fill();
    this.ctx.closePath();
  }

  destroy(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
    }

    document.removeEventListener('keydown', this.handleKeyDown.bind(this));
    document.removeEventListener('keyup', this.handleKeyUp.bind(this));
  }
}
