import { GameEngine } from './GameEngine.js';
import { GameRenderer } from './GameRenderer.js';
import { GameUI } from './GameUI.js';
import { GameStore } from '../store/GameStore.js';
import type { GameDimensions, GameState, PongGameConfig, BallState, PaddleState } from '../types/index.js';
import { DefaultGameConfig, GameConstants, GameInputKeys } from '../constants/index.js';
import { api } from '@shared/utils/api.js';

export class PongGame {
  private canvas: HTMLCanvasElement;
  private gameEngine: GameEngine;
  private gameRenderer: GameRenderer;
  private gameUI: GameUI;
  private animationId: number | null = null;

  private leftScore = 0;
  private rightScore = 0;
  private gameActive = false;
  private gameStarted = false;
  private lastUpdateTime = 0;

  private keysPressed: Record<string, boolean> = {};
  private boundKeyDown = this.handleKeyDown.bind(this);
  private boundKeyUp = this.handleKeyUp.bind(this);

  private readonly config: PongGameConfig;
  private readonly dimensions: GameDimensions;

  private unsubscribeFromStore: (() => void) | null = null;

  private ws: WebSocket | null = null;

  constructor(config: PongGameConfig) {
    this.config = { ...DefaultGameConfig, ...config };

    this.dimensions = {
      width: this.config.canvasWidth || DefaultGameConfig.canvasWidth!,
      height: this.config.canvasHeight || DefaultGameConfig.canvasHeight!,
      paddleWidth: GameConstants.paddleWidth,
      paddleHeight: GameConstants.paddleHeight
    };

    this.canvas = this.createCanvas();
    this.gameEngine = new GameEngine(
      this.dimensions,
      this.config.paddleSpeed || DefaultGameConfig.paddleSpeed!,
      this.config.ballSpeed || DefaultGameConfig.ballSpeed!
    );
    this.gameRenderer = new GameRenderer(this.canvas, this.dimensions, this.config);
    this.gameUI = new GameUI(this.config);

    this.setupEventListeners();
    this.initializeScores();
    this.initializeStore();

    if (this.config.gameId) {
      this.initalizeWebsocket();
    }
  }

  private initializeStore(): void {
    GameStore.initializeGame({
      gameId: this.config.gameId,
      player1Id: this.config.player1Id!,
      player2Id: this.config.player2Id!,
      player1Name: this.config.player1Name || 'Player 1',
      player2Name: this.config.player2Name || 'Player 2',
      player1Color: this.config.player1Color,
      player2Color: this.config.player2Color,
      winningScore: this.config.winningScore,
      initialPlayer1Score: this.config.initialPlayer1Score,
      initialPlayer2Score: this.config.initialPlayer2Score
    });

    this.unsubscribeFromStore = GameStore.subscribe((_state) => {
      const storeScores = GameStore.getScores();
      if (storeScores.left !== this.leftScore || storeScores.right !== this.rightScore) {
        this.leftScore = storeScores.left;
        this.rightScore = storeScores.right;
        this.updateScore();
      }
    });
  }

  initalizeWebsocket() {
    try {
      const baseurl = import.meta.env.VITE_API_URL || 'wss://localhost:3040';
      console.log(baseurl);
      console.log(this.config.gameId);
      const wsUrl = baseurl + '/pingpong/api/games/' + this.config.gameId + '/websocket';

      console.log(wsUrl);

      this.ws = api.connectWebsocket(wsUrl);

      this.ws.onmessage = (message) => {
        try {
          const update = JSON.parse(message.data);
          if (update.position) {
            this.updatePosition(update.position);
          }
          if (update.message || update.message === null) {
            this.updateMessage(update.message);
          }
          if (update.score) {
            this.setScores(update.score.left, update.score.right);
          }
          if (update.status) {
            this.updateStatus(update.status);
          }
          if (update.status != 'end') {
            this.draw();
          }
        } catch (error) {
          console.error('Error parsing websocket message:', error);
        }
      }

      this.ws.onclose = (event) => {
        console.log('WebSocket closed:', event);
        this.ws = null;
      }

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        GameStore.setError('Connection error occurred');
      }
    } catch (error) {
      console.error('Failed to initialize websocket:', error);
      GameStore.setError('Failed to connect to game server');
    }
  }

  render(): HTMLElement {
    const container = this.gameUI.createGameContainer();

    container.appendChild(this.gameUI.createGameTitle());
    container.appendChild(this.gameUI.createPlayersDisplay());
    container.appendChild(this.gameUI.createScoreDisplay());
    container.appendChild(this.canvas);

    const controls = this.gameUI.createControlsInfo();
    if (controls) {
      container.appendChild(controls);
    }

    container.appendChild(this.gameUI.createStatusContainer());

    const resetButton = this.gameUI.createResetButton(() => this.handleReset());
    if (resetButton) {
      container.appendChild(resetButton);
    }

    return container;
  }

  startGame(): void {
    if (this.config.initialPlayer1Score !== undefined && this.config.initialPlayer2Score !== undefined) {
      if (!this.gameStarted) {
        this.leftScore = this.config.initialPlayer1Score;
        this.rightScore = this.config.initialPlayer2Score;
        this.updateScore();
      }
    }

    this.gameActive = true;
    this.gameStarted = false;
    this.lastUpdateTime = performance.now();

    GameStore.setGameActive(true);
    GameStore.setGameStarted(false);

    this.draw();
  }

  resetGame(startAfterReset = false): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    this.gameEngine.reset();
    this.leftScore = 0;
    this.rightScore = 0;
    this.updateScore();

    GameStore.resetGame();

    void this.syncGameStateToBackend();

    if (startAfterReset) {
      this.gameActive = true;
      this.gameStarted = false;
      this.lastUpdateTime = performance.now();

      GameStore.setGameActive(true);
      GameStore.setGameStarted(false);

      this.draw();
    }
  }

  destroy(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
    }

    document.removeEventListener('keydown', this.boundKeyDown);
    document.removeEventListener('keyup', this.boundKeyUp);

    if (this.unsubscribeFromStore) {
      this.unsubscribeFromStore();
      this.unsubscribeFromStore = null;
    }

    if (this.ws) {
      this.ws.close();
    }
    GameStore.endGame();
  }

  private sendWebSocketMessage(message: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  getScores(): { left: number; right: number } {
    return { left: this.leftScore, right: this.rightScore };
  }

  setScores(player1Score: number, player2Score: number): void {
    const p1s = Number(player1Score);
    const p2s = Number(player2Score);

    if (this.leftScore === p1s && this.rightScore === p2s) {
      return;
    }

    this.leftScore = p1s;
    this.rightScore = p2s;
    this.gameUI.updateScore(this.leftScore, this.rightScore);

    if (this.config.player1Id) {
      GameStore.updateScore(this.config.player1Id, p1s);
    }
    if (this.config.player2Id) {
      GameStore.updateScore(this.config.player2Id, p2s);
    }
  }

  getPlayer1Id(): number | undefined {
    return this.config.player1Id;
  }

  getPlayer2Id(): number | undefined {
    return this.config.player2Id;
  }

  private createCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.dimensions.width;
    canvas.height = this.dimensions.height;
    canvas.className = 'border border-gray-300 bg-black mx-auto block';
    canvas.tabIndex = 0;
    return canvas;
  }

  private setupEventListeners(): void {
    document.removeEventListener('keydown', this.boundKeyDown);
    document.removeEventListener('keyup', this.boundKeyUp);
    document.addEventListener('keydown', this.boundKeyDown);
    document.addEventListener('keyup', this.boundKeyUp);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (GameInputKeys.preventDefault.includes(e.key)) {
      e.preventDefault();
    }

    if (GameInputKeys.startGame.includes(e.key) && !this.gameStarted && this.gameActive) {
      // Only allow Enter key to start game in practice mode
      if (this.config.isPracticeMode) {
        this.gameStarted = true;

        GameStore.setGameStarted(true);

        this.gameLoop();
      }
    }

    this.keysPressed[e.key] = true;
    if (e.key === 'ArrowUp') {
      this.sendWebSocketMessage({keydown: 'up'});
    } else if (e.key === 'ArrowDown') {
      this.sendWebSocketMessage({keydown: 'down'});
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysPressed[e.key] = false;
    if (e.key === 'ArrowUp') {
      this.sendWebSocketMessage({keyup: 'up'});
    } else if (e.key === 'ArrowDown') {
      this.sendWebSocketMessage({keyup: 'down'});
    }
  }

  private initializeScores(): void {
    this.leftScore = this.config.initialPlayer1Score ?? 0;
    this.rightScore = this.config.initialPlayer2Score ?? 0;
    this.updateScore();
  }

  private handleReset(): void {
    this.resetGame();
    this.startGame();
  }

  private gameLoop(): void {
    if (!this.gameActive) return;

    this.update();

    if (!this.ws) {
      this.draw();
    }

    this.animationId = requestAnimationFrame(this.gameLoop.bind(this));
  }

  private update(): void {
    const currentTime = performance.now();
    let deltaTime = (currentTime - this.lastUpdateTime) / 1000;
    this.lastUpdateTime = currentTime;

    if (deltaTime > GameConstants.maxDeltaTime) {
      deltaTime = GameConstants.maxDeltaTime;
    }

    this.gameEngine.updatePaddles(this.keysPressed, deltaTime, Boolean(this.config.aiEnabled), Boolean(this.config.isPracticeMode));

    if (!this.gameStarted) return;

    // Disable local updateBall in tournament games as server handles game state
    const scoreResult = this.config.isPracticeMode ? this.gameEngine.updateBall(deltaTime) : null;

    if (scoreResult === 'left') {
      this.leftScore++;
      this.gameStarted = false;
      this.updateScore();

      // Sync with store
      if (this.config.player1Id) {
        GameStore.updateScore(this.config.player1Id, this.leftScore);
      }
      GameStore.setGameStarted(false);

      void this.handleScoreUpdate(this.config.player1Id, this.leftScore);
    } else if (scoreResult === 'right') {
      this.rightScore++;
      this.gameStarted = false;
      this.updateScore();

      // Sync with store
      if (this.config.player2Id) {
        GameStore.updateScore(this.config.player2Id, this.rightScore);
      }
      GameStore.setGameStarted(false);

      void this.handleScoreUpdate(this.config.player2Id, this.rightScore);
    }

    // Sync ball and paddle positions with store
    const ball = this.gameEngine.getBall();
    const leftPaddle = this.gameEngine.getLeftPaddle();
    const rightPaddle = this.gameEngine.getRightPaddle();

    this.sendWebSocketMessage({ball, leftPaddle, rightPaddle});
  }

  updateStatus(status: string): void {
    if (status === 'end') {
      this.checkWinCondition();
    }
  }

  updatePosition(positions: { ball: BallState, leftPaddle: PaddleState, rightPaddle: PaddleState }): void {
    const { ball, leftPaddle, rightPaddle } = positions;
    GameStore.updateBallPosition(ball.x, ball.y, ball.speedX, ball.speedY);
    GameStore.updatePaddlePosition('left', leftPaddle.y);
    GameStore.updatePaddlePosition('right', rightPaddle.y);
    this.gameEngine.setPositions(ball, leftPaddle, rightPaddle);
  }

  updateMessage(message: string): void {
    this.gameEngine.setMessage(message);
  }

  private draw(): void {
    const ball = this.gameEngine.getBall();
    const leftPaddle = this.gameEngine.getLeftPaddle();
    const rightPaddle = this.gameEngine.getRightPaddle();
    const message = this.gameEngine.getMessage();

    this.gameRenderer.render(ball, leftPaddle, rightPaddle, true, true, message);
  }

  private async handleScoreUpdate(playerId?: number, newScore?: number): Promise<void> {
    try {
      const numericScore = Number(newScore);
      await this.syncScoreToBackend(playerId, numericScore);
      await this.syncGameStateToBackend();
      this.checkWinCondition();
    } catch (error) {
      console.error('Failed to handle score update:', error);
      GameStore.setError('Failed to update score');
    }
  }

  private checkWinCondition(): void {
    const winningScore = this.config.winningScore || DefaultGameConfig.winningScore!;

    if (this.leftScore >= winningScore || this.rightScore >= winningScore) {
      this.gameActive = false;

      // Sync with store
      GameStore.setGameActive(false);
      GameStore.endGame();

      if (this.animationId !== null) {
        cancelAnimationFrame(this.animationId);
        this.animationId = null;
      }

      const isLeftWinner = this.leftScore > this.rightScore;
      const winnerId = isLeftWinner ?
        (this.config.player1Id ?? 0) :
        (this.config.player2Id ?? 0);

      const winnerName = isLeftWinner ?
        (this.config.player1Name || 'Player 1') :
        (this.config.player2Name || 'Player 2');

      this.showGameEndModal(winnerName, winnerId);
    }
  }

  private updateScore(): void {
    this.gameUI.updateScore(this.leftScore, this.rightScore);
    this.config.onScoreChange?.(this.leftScore, this.rightScore);
  }

  private showGameEndModal(winnerName: string, winnerId: number): void {
    const modal = this.gameUI.createGameEndModal(
      winnerName,
      this.leftScore,
      this.rightScore,
      () => this.config.onGameEnd?.(winnerId)
    );

    document.body.appendChild(modal);
  }

  private async syncScoreToBackend(playerId?: number, newScore?: number): Promise<void> {
    if (!this.config.gameId || !playerId || !this.config.onGameScoreUpdate) {
      return;
    }

    try {
      await this.config.onGameScoreUpdate(playerId, newScore || 0);
    } catch (error) {
      console.error('Failed to sync score to backend:', error);
      GameStore.setError('Failed to sync score to server');
      throw error;
    }
  }

  private async syncGameStateToBackend(): Promise<void> {
    if (!this.config.gameId || !this.config.onGameStateUpdate || !this.gameActive) {
      return;
    }

    const gameState: GameState = {
      players: [
        { id: this.config.player1Id || 0, score: this.leftScore },
        { id: this.config.player2Id || 0, score: this.rightScore }
      ],
      ball: {
        x: this.gameEngine.getBall().x,
        y: this.gameEngine.getBall().y,
        velocityX: this.gameEngine.getBall().speedX,
        velocityY: this.gameEngine.getBall().speedY
      },
      paddles: {
        left: this.gameEngine.getLeftPaddle().y,
        right: this.gameEngine.getRightPaddle().y
      },
      lastUpdate: new Date().toISOString()
    };

    try {
      await this.config.onGameStateUpdate(gameState);
    } catch (error) {
      console.error('Failed to sync game state to backend:', error);
      GameStore.setError('Failed to sync game state to server');
      throw error;
    }
  }
}
