import type { GameConfig } from '../types/index.js';

export const GameConstants = {
  paddleWidth: 10,
  paddleHeight: 100,
  ballRadius: 10,
  maxDeltaTime: 0.1
} as const;

export const GameDimensions = {
  defaultCanvasWidth: 800,
  defaultCanvasHeight: 500
} as const;

export const GamePhysics = {
  defaultPaddleSpeed: 400,
  defaultBallSpeed: 250
} as const;

export const GameRules = {
  defaultWinningScore: 11
} as const;

export const DefaultGameConfig: Partial<GameConfig> = {
  canvasWidth: GameDimensions.defaultCanvasWidth,
  canvasHeight: GameDimensions.defaultCanvasHeight,
  paddleSpeed: GamePhysics.defaultPaddleSpeed,
  ballSpeed: GamePhysics.defaultBallSpeed,
  winningScore: GameRules.defaultWinningScore,
  showControls: false,
  showResetButton: false,
  player1Color: 'white',
  player2Color: 'white',
  aiEnabled: false,
  isPracticeMode: false
};
