import { Store } from '@shared/store/Store.js';
import { NotificationStore } from '@shared/store/NotificationStore.js';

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

const initialGameState: GameStoreState = {
  gameId: null,
  isPlaying: false,
  isActive: false,
  isStarted: false,
  players: [],
  ballPosition: { x: 400, y: 250, speedX: 250, speedY: 250 },
  paddlePositions: { left: 200, right: 200 },
  settings: {
    winningScore: 11,
    paddleSpeed: 400,
    ballSpeed: 250,
    canvasWidth: 800,
    canvasHeight: 500
  },
  loading: false,
  error: null,
  success: null
};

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

class GameStoreImpl extends Store<GameStoreState> implements GameActions {
  private notificationStore: NotificationStore;

  constructor() {
    super(initialGameState, 'game-store');
    this.notificationStore = NotificationStore.getInstance();
  }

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
  }): void {
    const players = [
      {
        id: config.player1Id,
        name: config.player1Name,
        score: config.initialPlayer1Score ?? 0,
        color: config.player1Color ?? 'white'
      },
      {
        id: config.player2Id,
        name: config.player2Name,
        score: config.initialPlayer2Score ?? 0,
        color: config.player2Color ?? 'white'
      }
    ];

    const settings = {
      ...this.getState().settings,
      winningScore: config.winningScore ?? this.getState().settings.winningScore
    };

    this.setState({
      gameId: config.gameId ?? null,
      players,
      settings,
      isPlaying: false,
      isActive: false,
      isStarted: false,
      ballPosition: {
        x: settings.canvasWidth / 2,
        y: settings.canvasHeight / 2,
        speedX: settings.ballSpeed,
        speedY: settings.ballSpeed
      },
      paddlePositions: {
        left: settings.canvasHeight / 2 - 50,
        right: settings.canvasHeight / 2 - 50
      },
      error: null
    });
  }

  startGame(): void {
    this.setState({
      isPlaying: true,
      isActive: true,
      isStarted: false, // Will be set to true when player presses Enter
      error: null
    });
  }

  endGame(): void {
    this.setState({
      isPlaying: false,
      isActive: false,
      isStarted: false
    });
  }

  resetGame(): void {
    const { settings } = this.getState();
    this.setState({
      players: this.getState().players.map(player => ({ ...player, score: 0 })),
      ballPosition: {
        x: settings.canvasWidth / 2,
        y: settings.canvasHeight / 2,
        speedX: settings.ballSpeed,
        speedY: settings.ballSpeed
      },
      paddlePositions: {
        left: settings.canvasHeight / 2 - 50,
        right: settings.canvasHeight / 2 - 50
      },
      isStarted: false,
      error: null
    });
  }

  updateScore(playerId: number, newScore: number): void {
    const { players } = this.getState();
    const updatedPlayers = players.map(player =>
      player.id === playerId ? { ...player, score: newScore } : player
    );

    this.setState({ players: updatedPlayers });
  }

  updateBallPosition(x: number, y: number, speedX?: number, speedY?: number): void {
    const currentBall = this.getState().ballPosition;
    this.setState({
      ballPosition: {
        x,
        y,
        speedX: speedX ?? currentBall.speedX,
        speedY: speedY ?? currentBall.speedY
      }
    });
  }

  updatePaddlePosition(side: 'left' | 'right', position: number): void {
    this.setState({
      paddlePositions: {
        ...this.getState().paddlePositions,
        [side]: position
      }
    });
  }

  setGameActive(active: boolean): void {
    this.setState({ isActive: active });
  }

  setGameStarted(started: boolean): void {
    this.setState({ isStarted: started });
  }

  updateSettings(settings: Partial<GameStoreState['settings']>): void {
    const currentSettings = this.getState().settings;
    this.setState({
      settings: { ...currentSettings, ...settings }
    });
  }

  setError(error: string | null): void {
    this.setState({ error });
    if (error) {
      this.notificationStore.error(error);
    }
  }

  setSuccess(message: string | null): void {
    this.setState({ success: message });
    if (message) {
      this.notificationStore.success(message);
    }
  }

  clearMessages(): void {
    this.setState({ error: null, success: null });
  }

  // Utility methods for backward compatibility
  getScores(): { left: number; right: number } {
    const { players } = this.getState();
    return {
      left: players[0]?.score ?? 0,
      right: players[1]?.score ?? 0
    };
  }

  getPlayerById(playerId: number): GameStoreState['players'][0] | null {
    return this.getState().players.find(player => player.id === playerId) ?? null;
  }
}

export const GameStore = new GameStoreImpl();
