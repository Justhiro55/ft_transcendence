export interface GameConfig {
  player1Name: string;
  player2Name: string;
  player1Color: string;
  player2Color: string;
  winningScore: number;
  initialPlayer1Score?: number;
  initialPlayer2Score?: number;
  player1Id?: number;
  player2Id?: number;
  gameId?: string;
  showControls?: boolean;
  showResetButton?: boolean;
  canvasWidth?: number;
  canvasHeight?: number;
  paddleSpeed?: number;
  ballSpeed?: number;
}

export interface GameState {
  players: Array<{ id: number; score: number }>;
  ball: {
    x: number;
    y: number;
    velocityX: number;
    velocityY: number;
  };
  paddles: {
    left: number;
    right: number;
  };
  lastUpdate: string;
}

export interface GameCallbacks {
  onScoreChange?: (leftScore: number, rightScore: number) => void;
  onGameEnd?: (leftScore: number, rightScore: number) => void | Promise<void>;
  onGameStateUpdate?: (gameState: GameState) => Promise<void>;
  onGameScoreUpdate?: (playerId: number, newScore: number) => Promise<void>;
  onGameComplete?: (winnerId: number) => Promise<void>;
}

interface GameEndCallback {
  (winnerId: number): void | Promise<void>;
}

export interface PongGameConfig extends GameConfig, GameCallbacks {
  onGameEnd?: GameEndCallback;
  onScoreChange?: (leftScore: number, rightScore: number) => void;
  onGameScoreUpdate?: (playerId: number, newScore: number) => Promise<void>;
  onGameStateUpdate?: (state: GameState) => Promise<void>;
}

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

export interface DefaultPongConfig {
  canvasWidth: number;
  canvasHeight: number;
  paddleSpeed: number;
  ballSpeed: number;
  player1Name: string;
  player2Name: string;
  player1Color: string;
  player2Color: string;
  winningScore: number;
  showControls: boolean;
  showResetButton: boolean;
  player1Id: number;
  player2Id: number;
}
