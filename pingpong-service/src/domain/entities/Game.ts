export enum GameStatus {
  WAITING = 'waiting',
  PLAYING = 'playing',
  FINISHED = 'finished',
}

export interface GamePlayer {
  id: number;
  score: number;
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

export interface TournamentMatchInterface {
  id: string;
  tournamentId: number;
  gameId?: string;
  round?: number;
  player1Id?: number;
  player2Id?: number;
  winnerId?: number;
  nextMatchId?: string;
  status: string;
}

export interface Game {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  status: GameStatus;
  players: number[];
  winner?: number;
  state: GameState;
  metadata?: {
    type?: string;
    matchId?: string;
    [key: string]: any;
  };
  tournamentMatches?: TournamentMatchInterface[];
}

export interface GameCreateOptions {
  players: number[];
}

export class GameEntity implements Game {
  public id: string;
  public createdAt: Date;
  public updatedAt: Date;
  public status: GameStatus;
  public players: number[];
  public winner?: number;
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

    this.state = {
      players: options.players.map(id => ({
        id,
        score: 0,
      })),
      ball: {
              x: 50,
      y: 50,
      velocityX: Math.random() > 0.5 ? 1 : -1,
      velocityY: Math.random() > 0.5 ? 1 : -1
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

  public setWinner(playerId: number): void {
    this.winner = playerId;
    this.status = GameStatus.FINISHED;
    this.updatedAt = new Date();
  }
}
