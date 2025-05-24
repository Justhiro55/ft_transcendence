import { Game } from "../../domain/entities/Game.js";

export interface GameRepository {
  create(game: Game): Promise<Game>;
  findById(id: string): Promise<Game | null>;
  findAll(): Promise<Game[]>;
  findByPlayerId(playerId: string): Promise<Game[]>;
  findActiveByPlayerId(playerId: string): Promise<Game[]>;
  update(game: Game): Promise<Game>;
  delete(id: string): Promise<boolean>;
}
