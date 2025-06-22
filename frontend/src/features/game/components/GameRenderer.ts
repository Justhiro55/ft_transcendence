import type { GameDimensions, BallState, PaddleState, GameConfig } from '../types/index.js';

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private dimensions: GameDimensions;
  private colors: { player1: string; player2: string };

  constructor(
    canvas: HTMLCanvasElement,
    dimensions: GameDimensions,
    config: Pick<GameConfig, 'player1Color' | 'player2Color'>
  ) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas context not available');
    }

    this.ctx = context;
    this.dimensions = dimensions;
    this.colors = {
      player1: config.player1Color,
      player2: config.player2Color
    };
  }

  render(
    ball: BallState,
    leftPaddle: PaddleState,
    rightPaddle: PaddleState,
    gameStarted: boolean,
    gameActive: boolean
  ): void {
    this.clearCanvas();
    this.drawCenterLine();
    this.drawPaddles(leftPaddle, rightPaddle);
    this.drawBall(ball);

    if (!gameStarted && gameActive) {
      this.drawStartMessage();
    }
  }

  private clearCanvas(): void {
    this.ctx.fillStyle = 'black';
    this.ctx.fillRect(0, 0, this.dimensions.width, this.dimensions.height);
  }

  private drawCenterLine(): void {
    this.ctx.beginPath();
    this.ctx.setLineDash([10, 15]);
    this.ctx.moveTo(this.dimensions.width / 2, 0);
    this.ctx.lineTo(this.dimensions.width / 2, this.dimensions.height);
    this.ctx.strokeStyle = 'white';
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  private drawPaddles(leftPaddle: PaddleState, rightPaddle: PaddleState): void {
    this.ctx.fillStyle = this.colors.player1 === 'red' ? 'red' : 'white';
    this.ctx.fillRect(0, leftPaddle.y, this.dimensions.paddleWidth, this.dimensions.paddleHeight);

    this.ctx.fillStyle = this.colors.player2 === 'blue' ? 'blue' : 'white';
    this.ctx.fillRect(
      this.dimensions.width - this.dimensions.paddleWidth,
      rightPaddle.y,
      this.dimensions.paddleWidth,
      this.dimensions.paddleHeight
    );
  }

  private drawBall(ball: BallState): void {
    this.ctx.beginPath();
    this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    this.ctx.fillStyle = 'white';
    this.ctx.fill();
    this.ctx.closePath();
  }

  private drawStartMessage(): void {
    this.ctx.fillStyle = 'white';
    this.ctx.font = 'bold 24px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(
      'Press Enter to Start',
      this.dimensions.width / 2,
      this.dimensions.height / 2 - 50
    );
  }
}
