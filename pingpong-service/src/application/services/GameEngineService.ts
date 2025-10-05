import { WebsockeBroadCaster } from "../../infrastructure/services/websocketBroadCaster.js";
import { randomUUID } from "crypto";
import { GameConstants, GameDefaultConfig } from './constants/Game.constants.js';
import { GameService } from "./GameService.js";
import { PlayerService } from "./PlayerService.js";
import { GameState, TournamentMatchInterface } from "../../domain/entities/Game.js";
import { TournamentService } from "./TournamentService.js";

const winScore = 5;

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
    if (moveRequest.left.down) {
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
      this.adjustBallAngle(this.leftPaddle.y);
    }

    if (this.checkRightPaddleCollision(previousBallX, previousBallY)) {
      this.ball.x = this.dimensions.width - this.dimensions.paddleWidth - this.ball.radius;
      this.ball.speedX = -Math.abs(this.ball.speedX);
      this.adjustBallAngle(this.rightPaddle.y);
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

interface FrameStatus {
  status: string;
  position: {
    ball: BallState,
    leftPaddle: PaddleState,
    rightPaddle: PaddleState,
  },
  message: string | null;
  score: {
    left: number,
    right: number,
  },
};

class GameInfo {
  gameEngine: GameEngine;
  lastUpdateTime: DOMHighResTimeStamp;
  tournamentId: number;
  matchId: string;
  player1Id: number | null;
  player2Id: number | null;
  player1: ConnectionId | null;
  player2: ConnectionId | null;
  update: paddleMovement;
  isStarted: boolean;
  isJoinedTwoPlayer: boolean;
  didPlayerLeave: boolean;
  isBallMoving: boolean;
  status: string;
  startTime: DOMHighResTimeStamp | null;
  prevMessage: string | null;
  prevFrameStatus: FrameStatus;
  gameState: GameState;

  constructor(gameState: GameState, match: TournamentMatchInterface) {
    this.gameEngine = new GameEngine({
        width: GameDefaultConfig.CanvasWidth,
        height: GameDefaultConfig.CanvasHeight,
        paddleWidth: GameConstants.paddleWidth,
        paddleHeight: GameConstants.paddleHeight
      },
      GameDefaultConfig.PaddleSpeed,
      GameDefaultConfig.BallSpeed
    );
    this.lastUpdateTime = performance.now();
    this.tournamentId = match.tournamentId;
    this.matchId = match.id;
    this.player1Id = match.player1Id || null;
    this.player2Id = match.player2Id || null;
    this.player1 = null;
    this.player2 = null;
    this.update = {
      left: { up: false, down: false, },
      right: { up: false, down: false, },
    },
    this.isStarted = false;
    this.isJoinedTwoPlayer = false;
    this.didPlayerLeave = false;
    this.isBallMoving = false;
    this.status = 'beforeStart';
    this.startTime = null;
    this.prevMessage = null;
    this.prevFrameStatus = {
      status: 'beforeStart',
      position: {
        ball: { x: 0, y: 0, speedX: 0, speedY: 0, radius: 0 },
        leftPaddle: { y: 0, speed: 0 },
        rightPaddle: { y: 0, speed: 0 },
      },
      message: null,
      score: { left: 0, right: 0, },
    };
    this.gameState = gameState;
  }
}

export class GameEngineService {
  private refreshRate = 1000 / 60;

  private intervalId: NodeJS.Timeout | number | null = null;
  private plaingGame = 0;
  private games: {
    [key: string]: GameInfo,
  } = {};

  constructor(
    private websocketBroadCaster: WebsockeBroadCaster,
    private gameService: GameService,
    private playerService: PlayerService,
    private tournamentService: TournamentService,
  ) {
    //TODO remove;
    //setInterval(() => {
    //  console.log('plaing count:', this.plaingGame);
    //}, 3000);
  }

  async connect(userId: any, gamePath: string, socket: any): Promise<ConnectionId | null> {
    const id = { connectionId: randomUUID(), userId: userId, gamePath: gamePath };
    const registerdGameInfo = await this.gameService.getGame(gamePath);
    if (registerdGameInfo === null || registerdGameInfo.players.length !== 2) {
      return null;
    }
    const player1 = await this.playerService.getPlayerById(registerdGameInfo.players[0]);
    const player2 = await this.playerService.getPlayerById(registerdGameInfo.players[1]);
    this.websocketBroadCaster.register(id.connectionId, socket, id.gamePath);
    if (!this.games) {
      console.log("!this.games");
    }
    if (!this.games[id.gamePath]) {
      let match: TournamentMatchInterface | undefined;
      if (registerdGameInfo.tournamentMatches) {
        for (const it of registerdGameInfo.tournamentMatches) {
          if (gamePath === it.gameId) {
            match = it;
            console.log('match:', it);
            break;
          }
        }
      }
      if (match === undefined) {
        console.log('unknown');
        match = {
          id: 'unknown',
          tournamentId: -1,
          status: 'unknown',
        }
      }
      this.games[id.gamePath] = new GameInfo(registerdGameInfo.state, match);
      console.log("create object");
    }
    if (player1.userId === userId) {
      this.games[id.gamePath].player1 = id;
    } else if (player2.userId === userId) {
      this.games[id.gamePath].player2 = id;
    } else {
      console.log('gameEngine.connect: ????');
      return id;
    }
    if (this.games[id.gamePath].player1 && this.games[id.gamePath].player2) {
      if (!this.games[id.gamePath].didPlayerLeave) {
        this.plaingGame++;
      }
      this.games[id.gamePath].isJoinedTwoPlayer = true;
      this.games[id.gamePath].didPlayerLeave = false;
      if (!this.games[id.gamePath].isBallMoving) {
        this.games[id.gamePath].startTime = performance.now() + 4 * 1000;
      }

      if (this.intervalId === null) {
        this.intervalId = setTimeout(this.gameLoop.bind(this), this.refreshRate);
      }
    }
    socket.send(JSON.stringify(this.games[id.gamePath].prevFrameStatus));
    return id;
  }

  disconnect(id: ConnectionId): void {
    try {

      this.websocketBroadCaster.unregister(id.connectionId, id.gamePath);
      let game = this.games[id.gamePath];
      game.isJoinedTwoPlayer = false;
      if (game.isStarted && (game.player1?.userId === id.userId || game.player2?.userId === id.userId)) {
        game.didPlayerLeave = true;
      }
      if (id === game.player1) {
        game.player1 = null;
      } else if (id === game.player2) {
        game.player2 = null;
      } else {
        return;
      }
      if (!this.games[id.gamePath]) {
        return;
      }
      const wsMessageObj = this.createWSMessage(this.games[id.gamePath]);
      this.websocketBroadCaster.broadcast(id.gamePath, JSON.stringify(wsMessageObj));
      if (!game.player1 && !game.player2 && game.isStarted) {
        game.gameEngine.reset();
        game.isStarted = false;
        this.plaingGame--;
        delete this.games[id.gamePath];
      }
      if (this.plaingGame === 0 && this.intervalId != undefined) {
        clearTimeout(this.intervalId);
        this.intervalId = null;
      }
    } catch (error: any) {
    }
  }

  async onMessage(message: string, id: ConnectionId): Promise<void> {
    try {
      const obj = JSON.parse(message);
      const game = this.games[id.gamePath];
      let update: { up: boolean, down: boolean };
      if (game.player1 === id) {
        update = game.update.left;
      } else if (game.player2 === id) {
        update = game.update.right;
      } else {
        console.log('player notfound');
        return;
      }

      if (obj.keydown) {
        if (obj.keydown === 'up') {
          update.up = true;
        } else if (obj.keydown == 'down') {
          update.down = true;
        }
      }
      if (obj.keyup) {
        if (obj.keyup === 'up') {
          update.up = false;
        } else if (obj.keyup == 'down') {
          update.down = false;
        }
      }
    } catch (e) {
      console.log('onmassage: ', e);
    }
  }

  private async updateGame(game: GameInfo, gameId: string): Promise<void> {
    if (!game.isStarted || (game.didPlayerLeave && !game.isBallMoving)) {
      return;
    }
    const now = performance.now();
    const engine = game.gameEngine;
    let deltaTime = (now - game.lastUpdateTime) / 1000;
    let point: string | null = null;
    game.lastUpdateTime = now;
    if (this.refreshRate < deltaTime) {
      deltaTime = this.refreshRate;
    }
    engine.updatePaddles(game.update, deltaTime);
    if (game.startTime && game.startTime < now) {
      game.isBallMoving = true;
      game.startTime = null;
    }
    if (game.isBallMoving) {
      point = engine.updateBall(deltaTime);
    }
    if (!point) {
      return;
    }
    if (point === 'left') {
      game.gameState.players[0].score++;
    } else if (point === 'right') {
      game.gameState.players[1].score++;
    }
    game.isBallMoving = false;
    game.startTime = now + 4 * 1000;

    await this.gameService.updateGameState(gameId, game.gameState);
    if (game.gameState.players[0].score === winScore) {
      await this.gameService.endGame(gameId, game.gameState.players[0].id);
      this.tournamentService.setMatchResult(game.tournamentId, game.matchId, game.gameState.players[0].id);
      game.status = 'end';
    } else if (game.gameState.players[1].score === winScore) {
      await this.gameService.endGame(gameId, game.gameState.players[1].id);
      this.tournamentService.setMatchResult(game.tournamentId, game.matchId, game.gameState.players[1].id);
      game.status = 'end';
    }
  }

  private createMessage(game: GameInfo): string | null {
    const now = performance.now();
    if (game.didPlayerLeave && game.isBallMoving) {
      return "the opponent has left";
    } else if (game.didPlayerLeave) {
      return "waiting for opponent re-entry...";
    } else if (game.startTime && now < game.startTime) {
      const untilStart = Math.floor((game.startTime - now) / 1000);
      if (untilStart) {
        return String(untilStart);
      } else {
        return "Go!!";
      }
    }
    return null;
  }

  getCurrentFrameStatus(game: GameInfo) {
    const engine = game.gameEngine;
    const state: FrameStatus = {
      status: game.status,
      position: {
        ball: engine.getBall(),
        leftPaddle: engine.getLeftPaddle(),
        rightPaddle: engine.getRightPaddle(),
      },
      message: this.createMessage(game),
      score: { left: game.gameState.players[0].score, right: game.gameState.players[1].score },
    }
    return state;
  }

  private createWSMessage(game: GameInfo): Object | null {
    const currentFrameStatus = this.getCurrentFrameStatus(game);
    const prevFrameStatus = game.prevFrameStatus;
    let payload: { status?: string, position?: object, message?: string | null, score?: object } = {};
    let haveUpdate = false;
    if (currentFrameStatus.status !== prevFrameStatus.status) {
      payload.status = currentFrameStatus.status;
      haveUpdate = true;
    }
    if (JSON.stringify(currentFrameStatus.position) !== JSON.stringify(prevFrameStatus.position)) {
      payload.position = currentFrameStatus.position;
      haveUpdate = true;
    }
    if (currentFrameStatus.message !== prevFrameStatus.message) {
      payload.message = currentFrameStatus.message;
      haveUpdate = true;
    }
    if (JSON.stringify(currentFrameStatus.score) !== JSON.stringify(prevFrameStatus.score)) {
      payload.score = currentFrameStatus.score;
      haveUpdate = true;
    }
    game.prevFrameStatus = currentFrameStatus;
    if (!haveUpdate) {
      return null;
    }
    return payload;
  }

  private async gameLoop() {
    for (const gameId in this.games) {
      const game = this.games[gameId];
      if ((!game.isStarted && !game.isJoinedTwoPlayer) || game.status === 'end') {
        continue;
      }
      if (game.isJoinedTwoPlayer) {
        game.isStarted = true;
      }
      await this.updateGame(game, gameId);
      const wsMessageObj = this.createWSMessage(game);
      if (wsMessageObj !== null) {
        this.websocketBroadCaster.broadcast(gameId, JSON.stringify(wsMessageObj));
      }
    }
    if (this.intervalId) {
      this.intervalId = setTimeout(this.gameLoop.bind(this), this.refreshRate);
    }
  }
}
