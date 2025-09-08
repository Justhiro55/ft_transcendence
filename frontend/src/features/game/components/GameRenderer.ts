import type { GameDimensions, BallState, PaddleState, GameConfig } from '../types/index.js';
import { GameRenderColors, GameRenderStyles, GameRenderText, GameRenderConfig } from '../constants/index.js';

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
    gameActive: boolean,
    message: string | undefined = undefined
  ): void {
    this.clearCanvas();
    this.drawCenterLine();
    this.drawPaddles(leftPaddle, rightPaddle);
    this.drawBall(ball);

    if (message) {
      this.drawMessage(GameRenderText.startMessage);
    } else if (!gameStarted && gameActive) {
      this.drawMessage(GameRenderText.startMessage);
    }
  }

  private clearCanvas(): void {
    this.ctx.fillStyle = GameRenderColors.background;
    this.ctx.fillRect(0, 0, this.dimensions.width, this.dimensions.height);
  }

  private drawCenterLine(): void {
    this.ctx.beginPath();
    this.ctx.setLineDash(GameRenderStyles.centerLineDash);
    this.ctx.moveTo(this.dimensions.width / 2, 0);
    this.ctx.lineTo(this.dimensions.width / 2, this.dimensions.height);
    this.ctx.strokeStyle = GameRenderColors.centerLine;
    this.ctx.stroke();
    this.ctx.setLineDash([]);
  }

  private drawPaddles(leftPaddle: PaddleState, rightPaddle: PaddleState): void {
    this.ctx.fillStyle = this.colors.player1 === 'red' ? GameRenderColors.paddleRed : GameRenderColors.paddleDefault;
    this.ctx.fillRect(0, leftPaddle.y, this.dimensions.paddleWidth, this.dimensions.paddleHeight);

    this.ctx.fillStyle = this.colors.player2 === 'blue' ? GameRenderColors.paddleBlue : GameRenderColors.paddleDefault;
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
    this.ctx.fillStyle = GameRenderColors.ball;
    this.ctx.fill();
    this.ctx.closePath();
  }

  private drawMessage(message: string): void {
    this.ctx.fillStyle = GameRenderColors.text;
    this.ctx.font = GameRenderStyles.font;
    this.ctx.textAlign = GameRenderStyles.textAlign;
    this.ctx.fillText(
      message,
      this.dimensions.width / 2,
      this.dimensions.height / 2 + GameRenderConfig.positions.startMessageYOffset
    );
  }
}
