import { Store } from './Store.js';
import { StoreDebugger } from './StoreDebugger.js';

// Game state interface
export interface GameState {
  gameId: string | null;
  isPlaying: boolean;
  players: {
    id: number;
    name: string;
    score: number;
  }[];
  ballPosition: {
    x: number;
    y: number;
  };
  settings: {
    winningScore: number;
    paddleSpeed: number;
    ballSpeed: number;
  };
}

// Initial game state
const initialGameState: GameState = {
  gameId: null,
  isPlaying: false,
  players: [],
  ballPosition: { x: 0, y: 0 },
  settings: {
    winningScore: 10,
    paddleSpeed: 5,
    ballSpeed: 5
  }
};

// Game store class
class GameStoreImpl {
  private store: Store<GameState>;
  private debugger: StoreDebugger<GameState>;

  constructor() {
    // Store game state in session storage (resets when browser tab is closed)
    this.store = new Store<GameState>(initialGameState, 'session-game-state');
    this.debugger = new StoreDebugger<GameState>(this.store, 'GameStore');

    // Enable debugger in development environment only
    if (import.meta.env.DEV) {
      this.debugger.enable();
    }
  }

  // Start game
  startGame(gameId: string, players: GameState['players']): void {
    this.store.setState({
      gameId,
      isPlaying: true,
      players,
      ballPosition: { x: 50, y: 50 } // Start in center
    });
  }

  // End game
  endGame(): void {
    this.store.setState({
      isPlaying: false
    });
  }

  // Reset game
  resetGame(): void {
    this.store.reset(initialGameState);
  }

  // Update score
  updateScore(playerId: number, newScore: number): void {
    const { players } = this.store.getState();
    const updatedPlayers = players.map(player =>
      player.id === playerId ? { ...player, score: newScore } : player
    );

    this.store.setState({ players: updatedPlayers });
  }

  // Update ball position
  updateBallPosition(x: number, y: number): void {
    this.store.setState({
      ballPosition: { x, y }
    });
  }

  // Update settings
  updateSettings(settings: Partial<GameState['settings']>): void {
    const currentSettings = this.store.getState().settings;
    this.store.setState({
      settings: { ...currentSettings, ...settings }
    });
  }

  // Subscribe to state changes
  subscribe(listener: (state: GameState) => void): () => void {
    return this.store.subscribe(listener);
  }

  // Get current state
  getState(): GameState {
    return this.store.getState();
  }

  // Print debug info
  debug(): void {
    this.debugger.printDebugInfo();
  }
}

// Singleton instance
export const GameStore = new GameStoreImpl();
