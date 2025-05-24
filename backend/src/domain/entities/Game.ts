export enum GameStatus {
  WAITING = 'waiting',
  PLAYING = 'playing',
  FINISHED = 'finished',
}

export interface GamePlayer {
  id: string;
  score: number;
  paddlePosition: number;
}

export interface Ball {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
}

export interface GameState {
  players: GamePlayer[];
  ball: Ball;
  lastUpdate: Date;
}

export interface Game {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  status: GameStatus;
  players: string[];
  winner?: string;
  state: GameState;
  metadata?: {
    type?: string;
    matchId?: string;
    [key: string]: any;
  };
}

export interface GameCreateOptions {
  players: string[];
}

export class GameEntity implements Game {
  public id: string;
  public createdAt: Date;
  public updatedAt: Date;
  public status: GameStatus;
  public players: string[];
  public winner?: string;
  public state: GameState;
  public metadata?: {
    type?: string;
    matchId?: string;
    [key: string]: any;
  };

  constructor(options: GameCreateOptions) {
    this.id = crypto.randomUUID();
    this.createdAt = new Date();
    this.updatedAt = new Date();
    this.status = GameStatus.WAITING;
    this.players = options.players;
    this.metadata = {};

    // Initialize game state with default values
    this.state = {
      players: options.players.map(id => ({
        id,
        score: 0,
        paddlePosition: 50, // center position (percentage)
      })),
      ball: {
        x: 50, // center X position (percentage)
        y: 50, // center Y position (percentage)
        velocityX: Math.random() > 0.5 ? 1 : -1, // Random initial direction
        velocityY: Math.random() > 0.5 ? 1 : -1, // Random initial direction
      },
      lastUpdate: new Date()
    };
  }

  public updateState(newState: Partial<GameState>): void {
    this.state = { ...this.state, ...newState };
    this.updatedAt = new Date();
  }

  public updateStatus(status: GameStatus): void {
    this.status = status;
    this.updatedAt = new Date();
  }

  public setWinner(playerId: string): void {
    this.winner = playerId;
    this.status = GameStatus.FINISHED;
    this.updatedAt = new Date();
  }
}
