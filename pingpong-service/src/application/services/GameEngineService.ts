import { WebsockeBroadCaster } from "../../infrastructure/services/websocketBroadCaster.js";
import { randomUUID } from "crypto";
import { GameConstants, GameDefaultConfig } from './constants/Game.constants.js';

export interface PaddleState {
  y: number;
  speed: number;
}

export interface BallState {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  radius: number;
}

export interface GameDimensions {
  width: number;
  height: number;
  paddleWidth: number;
  paddleHeight: number;
}

interface paddleMovement {
  left: { up: boolean; down: boolean; };
  right: { up: boolean; down: boolean; };
}

class GameEngine {
  private dimensions: GameDimensions;
  private ball: BallState;
  private leftPaddle: PaddleState;
  private rightPaddle: PaddleState;
  private baseSpeed: number;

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

  updatePaddles(moveRequest: paddleMovement, deltaTime: number): void {
    const paddleMovement = this.leftPaddle.speed * deltaTime;

    if (moveRequest.left.up) {
      this.leftPaddle.y = Math.max(0, this.leftPaddle.y - paddleMovement);
    }
    if (moveRequest.left.up) {
      this.leftPaddle.y = Math.min(
        this.dimensions.height - this.dimensions.paddleHeight,
        this.leftPaddle.y + paddleMovement
      );
    }

    if (moveRequest.right.up) {
      this.rightPaddle.y = Math.max(0, this.rightPaddle.y - paddleMovement);
    }
    if (moveRequest.right.down) {
      this.rightPaddle.y = Math.min(
        this.dimensions.height - this.dimensions.paddleHeight,
        this.rightPaddle.y + paddleMovement
      );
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
    } else if (this.ball.y + this.ball.radius > this.dimensions.height) {
      this.ball.y = this.dimensions.height - this.ball.radius;
      this.ball.speedY = -this.ball.speedY;
    }

    if (this.checkLeftPaddleCollision(previousBallX, previousBallY)) {
      this.ball.x = this.dimensions.paddleWidth + this.ball.radius;
      this.ball.speedX = Math.abs(this.ball.speedX);
    }

    if (this.checkRightPaddleCollision(previousBallX, previousBallY)) {
      this.ball.x = this.dimensions.width - this.dimensions.paddleWidth - this.ball.radius;
      this.ball.speedX = -Math.abs(this.ball.speedX);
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

  setPositions(ball: BallState, leftPaddle: PaddleState, rightPaddle: PaddleState) {
    this.ball.x = ball.x;
    this.ball.y = ball.y;
    this.leftPaddle.y = leftPaddle.y;
    this.rightPaddle.y = rightPaddle.y;
  }
}





export interface ConnectionId {
  connectionId: any;
  userId: any;
  gamePath: string;
}

export class GameEngineService {
  private refreshRate = 1000 / 60;
  
  private intervalId: NodeJS.Timeout | number | null = null;
  private plaingGame = 0;
  private games: {
    [key: string]: {
      gameEngine: GameEngine;
      lastUpdateTime: DOMHighResTimeStamp;
      player1: ConnectionId | null;
      player2: ConnectionId | null;
      update: paddleMovement;
    }
  } = {};

  constructor(private websocketBroadCaster: WebsockeBroadCaster) {}

  connect(userId: any, gamePath: string, socket: any): ConnectionId {
    const id = { connectionId: randomUUID(), userId: userId, gamePath: gamePath };
    this.websocketBroadCaster.register(id.connectionId, socket, id.gamePath);
    if (!this.games) {
      console.log("!this.games");
    }
    if (!this.games[id.gamePath]) {
      this.games[id.gamePath] = {
        gameEngine: new GameEngine(
          {
            width: GameDefaultConfig.CanvasWidth,
            height: GameDefaultConfig.CanvasHeight,
            paddleWidth: GameConstants.paddleWidth,
            paddleHeight: GameConstants.paddleHeight
          }, 
          GameDefaultConfig.PaddleSpeed,
          GameDefaultConfig.BallSpeed
        ),
        lastUpdateTime: performance.now(),
        player1: null,
        player2: null,
        update: {
          left: { up: false, down: false, },
          right: { up: false, down: false, },
        }
      };
      console.log("create object");
    }
    // TODO 適切な方に詰める //
    if (!this.games[id.gamePath].player1) {
      this.games[id.gamePath].player1 = id;
    } else if (!this.games[id.gamePath].player2) {
      this.games[id.gamePath].player2 = id;
    } else {
      console.log('gameEngine.connect: ????');
    }
    console.log("this.games:" , this.games);
    
    if (this.games[id.gamePath].player1 && this.games[id.gamePath].player2) {
      this.plaingGame++;
      if (this.intervalId === null) {
        this.intervalId = setInterval(this.gameLoop.bind(this), this.refreshRate);
      }
    }
    return id;
  }

  disconnect(id: ConnectionId): void {
    this.websocketBroadCaster.unregister(id.connectionId, id.gamePath);
    let game = this.games[id.gamePath];
    if (id === game.player1) {
      game.player1 = null;
    } else if (id === game.player2) {
      game.player2 = null;
    } else {
      console.log("disconnect: ???");
    }
    if (!game.player1 && !game.player2) {
      game.gameEngine.reset();
      this.plaingGame--;
    }
    if (this.plaingGame === 0 && this.intervalId != undefined) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  async onMessage(message: Object | String, id: ConnectionId): Promise<void> {
    let stringMessage: string;
    if (typeof message === 'string') {
      stringMessage = message;
    } else {
      stringMessage = JSON.stringify(message);
    }
    return this.websocketBroadCaster.broadcast(id.gamePath, stringMessage);
  }

  private gameLoop() {
    Object.keys(this.games).forEach(gameId => {
      const game = this.games[gameId]
      const engine = game.gameEngine;
      const now = performance.now();
      let deltaTime = (now - game.lastUpdateTime) / 1000;
      game.lastUpdateTime = now;
      if (0.1 < deltaTime) {
        deltaTime = this.refreshRate;
      }
      engine.updatePaddles(game.update, deltaTime);
      const point = engine.updateBall(deltaTime);
      const payload = { ball: engine.getBall(), leftPaddle: engine.getLeftPaddle(), rightPaddle: engine.getRightPaddle() }
      const message = JSON.stringify(payload);
      this.websocketBroadCaster.broadcast(gameId, message);
    });
  }
}
