import type { GameDimensions, BallState, PaddleState } from '../types/index.js';
import { GameConstants } from '../constants/index.js';

export class GameEngine {
  private dimensions: GameDimensions;
  private ball: BallState;
  private leftPaddle: PaddleState;
  private rightPaddle: PaddleState;
  private baseSpeed: number;
  private message: string | null = null;
  private aiThreshold: number = 80;
  private aiReactionDelay: number = 0.5;
  private lastReactionTime: number = 0;

  constructor(dimensions: GameDimensions, paddleSpeed: number = 400, ballSpeed: number = 250) {
    this.dimensions = dimensions;
    this.baseSpeed = ballSpeed;

    this.ball = {
      x: dimensions.width / 2,
      y: dimensions.height / 2,
      speedX: ballSpeed,
      speedY: ballSpeed,
      radius: GameConstants.ballRadius
    };

    this.leftPaddle = {
      y: dimensions.height / 2 - dimensions.paddleHeight / 2,
      speed: paddleSpeed
    };

    this.rightPaddle = {
      y: dimensions.height / 2 - dimensions.paddleHeight / 2,
      speed: paddleSpeed
    };
  }

  updatePaddles(keysPressed: Record<string, boolean>, deltaTime: number, aiEnabled: boolean = false, _isPracticeMode: boolean = false): void {
    const paddleMovement = this.leftPaddle.speed * deltaTime;

    if (aiEnabled) {
      this.updateAIPaddle(deltaTime);
    }

    if (keysPressed['ArrowUp']) {
      this.rightPaddle.y = Math.max(0, this.rightPaddle.y - paddleMovement);
    }
    if (keysPressed['ArrowDown']) {
      this.rightPaddle.y = Math.min(
        this.dimensions.height - this.dimensions.paddleHeight,
        this.rightPaddle.y + paddleMovement
      );
    }
  }

  private updateAIPaddle(deltaTime: number): void {
    const paddleMovement = this.leftPaddle.speed * deltaTime;
    const ballY = this.ball.y;
    const ballX = this.ball.x;
    const ballSpeedX = this.ball.speedX;
    const ballSpeedY = this.ball.speedY;

    if (ballSpeedX < 0) {
      const timeToReachPaddle = Math.abs(ballX - this.dimensions.paddleWidth) / Math.abs(ballSpeedX);
      const predictionError = (Math.random() - 0.5) * 80;
      const predictedY = ballY + (ballSpeedY * timeToReachPaddle) + predictionError;

      const currentTime = Date.now();
      const timeSinceLastReaction = currentTime - this.lastReactionTime;
      const requiredDelay = this.aiReactionDelay * 1000;

      if (timeSinceLastReaction >= requiredDelay) {
        const paddleCenter = this.leftPaddle.y + this.dimensions.paddleHeight / 2;
        const distance = predictedY - paddleCenter;

        if (Math.abs(distance) > this.aiThreshold) {
          if (distance > 0) {
            this.leftPaddle.y = Math.min(
              this.dimensions.height - this.dimensions.paddleHeight,
              this.leftPaddle.y + paddleMovement
            );
          } else {
            this.leftPaddle.y = Math.max(0, this.leftPaddle.y - paddleMovement);
          }
          this.lastReactionTime = currentTime;
          this.aiReactionDelay = 0;
        }
      }
    }
  }

  updateBall(deltaTime: number): 'left' | 'right' | null {
    const previousBallX = this.ball.x;
    const previousBallY = this.ball.y;

    this.ball.x += this.ball.speedX * deltaTime;
    this.ball.y += this.ball.speedY * deltaTime;

    if (this.ball.y - this.ball.radius < 0) {
      this.ball.y = this.ball.radius;
      this.ball.speedY = -this.ball.speedY;
      this.updateAIParameters();
    } else if (this.ball.y + this.ball.radius > this.dimensions.height) {
      this.ball.y = this.dimensions.height - this.ball.radius;
      this.ball.speedY = -this.ball.speedY;
      this.updateAIParameters();
    }

    if (this.checkLeftPaddleCollision(previousBallX, previousBallY)) {
      this.ball.x = this.dimensions.paddleWidth + this.ball.radius;
      this.ball.speedX = Math.abs(this.ball.speedX);
      this.adjustBallAngle(this.leftPaddle.y);
      this.updateAIParameters();
    }

    if (this.checkRightPaddleCollision(previousBallX, previousBallY)) {
      this.ball.x = this.dimensions.width - this.dimensions.paddleWidth - this.ball.radius;
      this.ball.speedX = -Math.abs(this.ball.speedX);
      this.adjustBallAngle(this.rightPaddle.y);
      this.updateAIParameters();
    }

    if (this.ball.x < 0) {
      this.resetBall();
      return 'right';
    } else if (this.ball.x > this.dimensions.width) {
      this.resetBall();
      return 'left';
    }

    return null;
  }

  private checkLeftPaddleCollision(previousBallX: number, previousBallY: number): boolean {
    return (
      this.ball.x - this.ball.radius <= this.dimensions.paddleWidth &&
      previousBallX - this.ball.radius > this.dimensions.paddleWidth &&
      this.isBallInPaddleRange(this.leftPaddle.y, previousBallY)
    );
  }

  private checkRightPaddleCollision(previousBallX: number, previousBallY: number): boolean {
    return (
      this.ball.x + this.ball.radius >= this.dimensions.width - this.dimensions.paddleWidth &&
      previousBallX + this.ball.radius < this.dimensions.width - this.dimensions.paddleWidth &&
      this.isBallInPaddleRange(this.rightPaddle.y, previousBallY)
    );
  }

  private isBallInPaddleRange(paddleY: number, ballY: number): boolean {
    return (
      (ballY >= paddleY && ballY <= paddleY + this.dimensions.paddleHeight) ||
      (this.ball.y >= paddleY && this.ball.y <= paddleY + this.dimensions.paddleHeight) ||
      (ballY < paddleY && this.ball.y > paddleY + this.dimensions.paddleHeight) ||
      (ballY > paddleY + this.dimensions.paddleHeight && this.ball.y < paddleY)
    );
  }

  private adjustBallAngle(paddleY: number): void {
    const paddleCenter = paddleY + this.dimensions.paddleHeight / 2;
    const hitPosition = (this.ball.y - paddleCenter) / (this.dimensions.paddleHeight / 2);

    const clampedHitPosition = Math.max(-1, Math.min(1, hitPosition));

    const maxAngle = Math.PI / 4;
    const angle = clampedHitPosition * maxAngle;

    const currentSpeed = Math.sqrt(this.ball.speedX * this.ball.speedX + this.ball.speedY * this.ball.speedY);

    this.ball.speedY = Math.sin(angle) * currentSpeed;
    this.ball.speedX = Math.cos(angle) * currentSpeed * (this.ball.speedX > 0 ? 1 : -1);
  }

  resetBall(): void {
    this.ball.x = this.dimensions.width / 2;
    this.ball.y = this.dimensions.height / 2;
    this.ball.speedX = (Math.random() > 0.5 ? 1 : -1) * this.baseSpeed;
    this.ball.speedY = (Math.random() > 0.5 ? 1 : -1) * this.baseSpeed;
  }

  reset(): void {
    this.resetBall();
    this.leftPaddle.y = this.dimensions.height / 2 - this.dimensions.paddleHeight / 2;
    this.rightPaddle.y = this.dimensions.height / 2 - this.dimensions.paddleHeight / 2;
  }

  getBall(): BallState {
    return { ...this.ball };
  }

  getLeftPaddle(): PaddleState {
    return { ...this.leftPaddle };
  }

  getRightPaddle(): PaddleState {
    return { ...this.rightPaddle };
  }

  getMessage(): string | null {
    return this.message;
  }

  setPositions(ball: BallState, leftPaddle: PaddleState, rightPaddle: PaddleState) {
    this.ball.x = ball.x;
    this.ball.y = ball.y;
    this.leftPaddle.y = leftPaddle.y;
    this.rightPaddle.y = rightPaddle.y;
  }

  setMessage(message: string) {
    this.message = message;
  }

  private updateAIParameters(): void {
    this.aiThreshold = 60 + Math.random() * 40;
    if (this.aiReactionDelay === 0.5) {
      this.aiReactionDelay = 0.25 + Math.random() * 0.05;
    }
  }
}
