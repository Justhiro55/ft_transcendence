import { GameRepository } from "../../application/ports/GameRepository.js";
import { Game, GameStatus } from "../../domain/entities/Game.js";

export class InMemoryGameRepository implements GameRepository {
  private games: Map<string, Game>;

  constructor() {
    this.games = new Map<string, Game>();
  }

  async create(game: Game): Promise<Game> {
    this.games.set(game.id, { ...game });
    return game;
  }

  async findById(id: string): Promise<Game | null> {
    const game = this.games.get(id);
    return game ? { ...game } : null;
  }

  async findAll(): Promise<Game[]> {
    return Array.from(this.games.values()).map(game => ({ ...game }));
  }

  async findByPlayerId(playerId: string): Promise<Game[]> {
    return Array.from(this.games.values())
      .filter(game => game.players.includes(playerId))
      .map(game => ({ ...game }));
  }

  async findActiveByPlayerId(playerId: string): Promise<Game[]> {
    return Array.from(this.games.values())
      .filter(game =>
        game.players.includes(playerId) &&
        game.status !== GameStatus.FINISHED
      )
      .map(game => ({ ...game }));
  }

  async update(game: Game): Promise<Game> {
    this.games.set(game.id, { ...game });
    return game;
  }

  async delete(id: string): Promise<boolean> {
    return this.games.delete(id);
  }
}
