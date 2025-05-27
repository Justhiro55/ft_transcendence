import { Game } from "../../domain/entities/Game.js";

export interface GameRepository {
  create(game: Game): Promise<Game>;
  findById(id: string): Promise<Game | null>;
  findAll(): Promise<Game[]>;
  findByPlayerId(playerId: number): Promise<Game[]>;
  findActiveByPlayerId(playerId: number): Promise<Game[]>;
  update(game: Game): Promise<Game>;
  delete(id: string): Promise<boolean>;
}
