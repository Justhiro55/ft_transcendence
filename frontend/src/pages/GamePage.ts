import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

export class GamePage {
  private element: HTMLElement;
  private header: Header;
  private footer: Footer;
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

  private keysPressed: Record<string, boolean> = {};

  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'flex flex-col min-h-screen';

    this.header = new Header();
    this.footer = new Footer();

    this.gameContainer = document.createElement('div');
    this.gameContainer.className =
      'flex-grow flex flex-col items-center justify-center p-4';
  }

  render(): HTMLElement {
    this.element.innerHTML = '';

    this.element.appendChild(this.header.render());

    const main = document.createElement('main');
    main.className = 'flex-grow container mx-auto px-4 py-8';

    const gameTitle = document.createElement('h1');
    gameTitle.className = 'text-3xl font-bold mb-6 text-center';
    gameTitle.textContent = 'Pong Game';

    const gameInstructions = document.createElement('p');
    gameInstructions.className = 'text-lg text-gray-700 mb-8 text-center';
    gameInstructions.textContent =
      'Left Player: W (up), S (down) | Right Player: Arrow Up, Arrow Down';

    const gameWrapper = document.createElement('div');
    gameWrapper.className =
      'bg-white rounded-lg shadow-md p-6 mx-auto max-w-4xl';

    const scoreDisplay = document.createElement('div');
    scoreDisplay.className =
      'flex justify-center gap-8 mb-4 text-2xl font-bold';

    const leftScoreElement = document.createElement('div');
    leftScoreElement.id = 'left-score';
    leftScoreElement.textContent = '0';

    const scoreSeparator = document.createElement('div');
    scoreSeparator.textContent = '-';

    const rightScoreElement = document.createElement('div');
    rightScoreElement.id = 'right-score';
    rightScoreElement.textContent = '0';

    scoreDisplay.appendChild(leftScoreElement);
    scoreDisplay.appendChild(scoreSeparator);
    scoreDisplay.appendChild(rightScoreElement);

    this.canvas = document.createElement('canvas');
    this.canvas.width = 800;
    this.canvas.height = 500;
    this.canvas.className = 'border border-gray-300 bg-black mx-auto block';

    gameWrapper.appendChild(scoreDisplay);
    gameWrapper.appendChild(this.canvas);

    const controls = document.createElement('div');
    controls.className = 'mt-6 flex justify-center gap-4';

    const startButton = document.createElement('button');
    startButton.className =
      'bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    startButton.textContent = 'Start Game';
    startButton.addEventListener('click', () => this.startGame());

    const resetButton = document.createElement('button');
    resetButton.className =
      'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-200';
    resetButton.textContent = 'Reset Game';
    resetButton.addEventListener('click', () => this.resetGame());

    controls.appendChild(startButton);
    controls.appendChild(resetButton);

    gameWrapper.appendChild(controls);

    main.appendChild(gameTitle);
    main.appendChild(gameInstructions);
    main.appendChild(gameWrapper);

    this.element.appendChild(main);

    this.element.appendChild(this.footer.render());

    this.initGame();

    return this.element;
  }

  private initGame(): void {
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) return;

    const canvasWidth = this.canvas.width;
    const canvasHeight = this.canvas.height;

    this.leftPaddleY = canvasHeight / 2 - this.paddleHeight / 2;
    this.rightPaddleY = canvasHeight / 2 - this.paddleHeight / 2;

    this.ballX = canvasWidth / 2;
    this.ballY = canvasHeight / 2;

    this.leftScore = 0;
    this.rightScore = 0;

    this.draw();

    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    this.keysPressed[e.key] = true;
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysPressed[e.key] = false;
  }

  private startGame(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
    }
    this.gameLoop();
  }

  private resetGame(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    this.initGame();
    this.updateScore();
  }

  private gameLoop(): void {
    this.update();
    this.draw();
    this.animationId = requestAnimationFrame(this.gameLoop.bind(this));
  }

  private update(): void {
    if (!this.canvas) return;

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
    } else if (this.ballX > canvasWidth) {
      this.leftScore++;
      this.resetBall();
      this.updateScore();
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

    this.ctx.fillStyle = 'white';

    this.ctx.fillRect(0, this.leftPaddleY, this.paddleWidth, this.paddleHeight);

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
