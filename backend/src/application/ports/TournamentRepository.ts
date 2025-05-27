import { Tournament } from "../../domain/entities/Tournament.js";

export interface TournamentRepository {
  create(tournament: Tournament): Promise<Tournament>;
  findById(id: number): Promise<Tournament | null>;
  findAll(): Promise<Tournament[]>;
  findByStatus(status: string): Promise<Tournament[]>;
  findByPlayerId(playerId: number): Promise<Tournament[]>;
  update(tournament: Tournament): Promise<Tournament>;
  delete(id: number): Promise<boolean>;
}
