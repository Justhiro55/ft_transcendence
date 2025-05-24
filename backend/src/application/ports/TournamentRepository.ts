import { Tournament } from "../../domain/entities/Tournament.js";

export interface TournamentRepository {
  create(tournament: Tournament): Promise<Tournament>;
  findById(id: string): Promise<Tournament | null>;
  findAll(): Promise<Tournament[]>;
  findByStatus(status: string): Promise<Tournament[]>;
  findByPlayerId(playerId: string): Promise<Tournament[]>;
  update(tournament: Tournament): Promise<Tournament>;
  delete(id: string): Promise<boolean>;
}
