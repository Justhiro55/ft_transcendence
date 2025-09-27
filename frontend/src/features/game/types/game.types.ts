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
  aiEnabled?: boolean;
  isPracticeMode?: boolean;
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

export interface GameStoreState {
  // Game session state
  gameId: string | null;
  isPlaying: boolean;
  isActive: boolean;
  isStarted: boolean;

  // Player state
  players: {
    id: number;
    name: string;
    score: number;
    color: string;
  }[];

  // Game physics state
  ballPosition: {
    x: number;
    y: number;
    speedX: number;
    speedY: number;
  };

  paddlePositions: {
    left: number;
    right: number;
  };

  // Game configuration
  settings: {
    winningScore: number;
    paddleSpeed: number;
    ballSpeed: number;
    canvasWidth: number;
    canvasHeight: number;
  };

  // UI state
  loading: boolean;
  error: string | null;
  success: string | null;
}

export interface GameActions {
  // Game lifecycle
  initializeGame(config: {
    gameId?: string;
    player1Id: number;
    player2Id: number;
    player1Name: string;
    player2Name: string;
    player1Color?: string;
    player2Color?: string;
    winningScore?: number;
    initialPlayer1Score?: number;
    initialPlayer2Score?: number;
  }): void;

  startGame(): void;
  endGame(): void;
  resetGame(): void;

  // Game state updates
  updateScore(playerId: number, newScore: number): void;
  updateBallPosition(x: number, y: number, speedX?: number, speedY?: number): void;
  updatePaddlePosition(side: 'left' | 'right', position: number): void;

  // Game flow
  setGameActive(active: boolean): void;
  setGameStarted(started: boolean): void;

  // Settings
  updateSettings(settings: Partial<GameStoreState['settings']>): void;

  // Error handling
  setError(error: string | null): void;
  setSuccess(message: string | null): void;
  clearMessages(): void;
}
