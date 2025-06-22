import type { GameConfig } from '../types/index.js';

export const DEFAULT_GAME_CONFIG: Partial<GameConfig> = {
  canvasWidth: 800,
  canvasHeight: 500,
  paddleSpeed: 400,
  ballSpeed: 250,
  winningScore: 11,
  showControls: false,
  showResetButton: false,
  player1Color: 'white',
  player2Color: 'white'
};

export const GAME_CONSTANTS = {
  PADDLE_WIDTH: 10,
  PADDLE_HEIGHT: 100,
  BALL_RADIUS: 10,
  MAX_DELTA_TIME: 0.1
} as const;
