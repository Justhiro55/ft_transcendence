import { GameEngine } from './GameEngine.js';
import { GameRenderer } from './GameRenderer.js';
import { GameUI } from './GameUI.js';
import type { GameConfig, GameCallbacks, GameDimensions, GameState } from '../types/index.js';
import { DefaultGameConfig, GameConstants, GameInputKeys } from '../constants/index.js';

interface PongGameConfig extends GameConfig, GameCallbacks {}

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
      this.leftScore = this.config.initialPlayer1Score;
      this.rightScore = this.config.initialPlayer2Score;
      this.updateScore();
    } else {
      this.resetGame();
    }

    this.gameActive = true;
    this.gameStarted = false;
    this.lastUpdateTime = performance.now();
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
    void this.syncGameStateToBackend();

    if (startAfterReset) {
      // Start game in ready state (without restoring initial scores)
      this.gameActive = true;
      this.gameStarted = false;
      this.lastUpdateTime = performance.now();
      this.draw();
    }
  }

  destroy(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
    }

    document.removeEventListener('keydown', this.boundKeyDown);
    document.removeEventListener('keyup', this.boundKeyUp);
  }

  getScores(): { left: number; right: number } {
    return { left: this.leftScore, right: this.rightScore };
  }

  setScores(player1Score: number, player2Score: number): void {
    this.leftScore = Number(player1Score);
    this.rightScore = Number(player2Score);
    this.updateScore();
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
      this.gameStarted = true;
      this.gameLoop();
    }

    this.keysPressed[e.key] = true;
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysPressed[e.key] = false;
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
    this.draw();
    this.animationId = requestAnimationFrame(this.gameLoop.bind(this));
  }

  private update(): void {
    const currentTime = performance.now();
    let deltaTime = (currentTime - this.lastUpdateTime) / 1000;
    this.lastUpdateTime = currentTime;

    if (deltaTime > GameConstants.maxDeltaTime) {
      deltaTime = GameConstants.maxDeltaTime;
    }

    this.gameEngine.updatePaddles(this.keysPressed, deltaTime);

    if (!this.gameStarted) return;

    const scoreResult = this.gameEngine.updateBall(deltaTime);

    if (scoreResult === 'left') {
      this.leftScore++;
      this.gameStarted = false;
      this.updateScore();
      void this.handleScoreUpdate(this.config.player1Id, this.leftScore);
    } else if (scoreResult === 'right') {
      this.rightScore++;
      this.gameStarted = false;
      this.updateScore();
      void this.handleScoreUpdate(this.config.player2Id, this.rightScore);
    }
  }

  private draw(): void {
    const ball = this.gameEngine.getBall();
    const leftPaddle = this.gameEngine.getLeftPaddle();
    const rightPaddle = this.gameEngine.getRightPaddle();

    this.gameRenderer.render(ball, leftPaddle, rightPaddle, this.gameStarted, this.gameActive);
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
    const winningScore = this.config.winningScore || DefaultGameConfig.winningScore!;

    if (this.leftScore >= winningScore || this.rightScore >= winningScore) {
      this.gameActive = false;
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

      this.showGameEndModal(winnerName);
      void this.notifyGameComplete(winnerId);
    }
  }

  private updateScore(): void {
    this.gameUI.updateScore(this.leftScore, this.rightScore);
    this.config.onScoreChange?.(this.leftScore, this.rightScore);
  }

  private showGameEndModal(winnerName: string): void {
    const modal = this.gameUI.createGameEndModal(
      winnerName,
      this.leftScore,
      this.rightScore,
      () => this.config.onGameEnd?.(this.leftScore, this.rightScore)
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
    }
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
}
