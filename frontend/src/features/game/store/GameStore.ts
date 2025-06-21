import { Store } from '@shared/store/Store.js';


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

class GameStoreImpl {
  private store: Store<GameState>;

  constructor() {
    this.store = new Store<GameState>(initialGameState, 'session-game-state');
  }

  startGame(gameId: string, players: GameState['players']): void {
    this.store.setState({
      gameId,
      isPlaying: true,
      players,
      ballPosition: { x: 50, y: 50 }
    });
  }

  endGame(): void {
    this.store.setState({
      isPlaying: false
    });
  }

  resetGame(): void {
    this.store.reset(initialGameState);
  }

  updateScore(playerId: number, newScore: number): void {
    const { players } = this.store.getState();
    const updatedPlayers = players.map(player =>
      player.id === playerId ? { ...player, score: newScore } : player
    );

    this.store.setState({ players: updatedPlayers });
  }

  updateBallPosition(x: number, y: number): void {
    this.store.setState({
      ballPosition: { x, y }
    });
  }

  updateSettings(settings: Partial<GameState['settings']>): void {
    const currentSettings = this.store.getState().settings;
    this.store.setState({
      settings: { ...currentSettings, ...settings }
    });
  }

  subscribe(listener: (state: GameState) => void): () => void {
    return this.store.subscribe(listener);
  }

  getState(): GameState {
    return this.store.getState();
  }
}

export const GameStore = new GameStoreImpl();
