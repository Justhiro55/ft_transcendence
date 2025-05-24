import { Game, GameEntity, GameStatus, GameState } from "../../domain/entities/Game.js";
import { GameRepository } from "../ports/GameRepository.js";
import { v4 as uuidv4 } from 'uuid';

export interface GameModel {
  id: string;
  players: string[];
  type: string;
  status: string;
  matchId?: string;
  startTime?: Date;
}

export class GameService {
  constructor(private gameRepository: GameRepository) {}

  async createGame(game: GameModel): Promise<Game> {
    const gameEntity = new GameEntity({
      players: game.players
    });

    // id를 별도로 설정
    gameEntity.id = game.id || uuidv4();

    // 메타데이터 추가
    gameEntity.metadata = {
      type: game.type,
      matchId: game.matchId
    };

    // 생성 시간 설정
    gameEntity.createdAt = game.startTime || new Date();
    gameEntity.updatedAt = new Date();

    return this.gameRepository.create(gameEntity);
  }

  async createGameFromPlayers(playerIds: string[]): Promise<Game> {
    if (playerIds.length < 2) {
      throw new Error("A game requires at least 2 players");
    }

    const game = new GameEntity({ players: playerIds });
    return this.gameRepository.create(game);
  }

  async getGame(id: string): Promise<Game | null> {
    return this.gameRepository.findById(id);
  }

  async getAllGames(): Promise<Game[]> {
    return this.gameRepository.findAll();
  }

  async getGamesByPlayerId(playerId: string): Promise<Game[]> {
    return this.gameRepository.findByPlayerId(playerId);
  }

  async getActiveGamesByPlayerId(playerId: string): Promise<Game[]> {
    return this.gameRepository.findActiveByPlayerId(playerId);
  }

  async startGame(id: string): Promise<Game> {
    const game = await this.gameRepository.findById(id);
    if (!game) {
      throw new Error(`Game with id ${id} not found`);
    }

    if (game.status !== GameStatus.WAITING) {
      throw new Error(`Game with id ${id} is not in waiting status`);
    }

    game.status = GameStatus.PLAYING;
    game.updatedAt = new Date();
    return this.gameRepository.update(game);
  }

  async updateGameState(id: string, state: Partial<GameState>): Promise<Game> {
    const game = await this.gameRepository.findById(id);
    if (!game) {
      throw new Error(`Game with id ${id} not found`);
    }

    if (game.status !== GameStatus.PLAYING) {
      throw new Error(`Game with id ${id} is not in playing status`);
    }

    game.state = { ...game.state, ...state };
    game.updatedAt = new Date();
    return this.gameRepository.update(game);
  }

  async endGame(id: string, winnerId: string): Promise<Game> {
    const game = await this.gameRepository.findById(id);
    if (!game) {
      throw new Error(`Game with id ${id} not found`);
    }

    if (!game.players.includes(winnerId)) {
      throw new Error(`Player with id ${winnerId} is not part of this game`);
    }

    game.status = GameStatus.FINISHED;
    game.winner = winnerId;
    game.updatedAt = new Date();
    return this.gameRepository.update(game);
  }

  async updatePaddlePosition(id: string, playerId: string, position: number): Promise<Game> {
    const game = await this.gameRepository.findById(id);
    if (!game) {
      throw new Error(`Game with id ${id} not found`);
    }

    if (game.status !== GameStatus.PLAYING) {
      throw new Error(`Game with id ${id} is not in playing status`);
    }

    const playerIndex = game.state.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) {
      throw new Error(`Player with id ${playerId} is not part of this game`);
    }

    // Ensure position is between 0 and 100
    const normalizedPosition = Math.max(0, Math.min(100, position));

    game.state.players[playerIndex].paddlePosition = normalizedPosition;
    game.state.lastUpdate = new Date();
    game.updatedAt = new Date();

    return this.gameRepository.update(game);
  }

  async updateScore(id: string, playerId: string, increment: number = 1): Promise<Game> {
    const game = await this.gameRepository.findById(id);
    if (!game) {
      throw new Error(`Game with id ${id} not found`);
    }

    if (game.status !== GameStatus.PLAYING) {
      throw new Error(`Game with id ${id} is not in playing status`);
    }

    const playerIndex = game.state.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) {
      throw new Error(`Player with id ${playerId} is not part of this game`);
    }

    game.state.players[playerIndex].score += increment;
    game.state.lastUpdate = new Date();
    game.updatedAt = new Date();

    return this.gameRepository.update(game);
  }

  async deleteGame(id: string): Promise<boolean> {
    return this.gameRepository.delete(id);
  }
}
