import { TournamentRepository } from "../../application/ports/TournamentRepository.js";
import { Tournament } from "../../domain/entities/Tournament.js";

export class InMemoryTournamentRepository implements TournamentRepository {
  private tournaments: Map<string, Tournament>;

  constructor() {
    this.tournaments = new Map<string, Tournament>();
  }

  async create(tournament: Tournament): Promise<Tournament> {
    this.tournaments.set(tournament.id, { ...tournament });
    return tournament;
  }

  async findById(id: string): Promise<Tournament | null> {
    const tournament = this.tournaments.get(id);
    return tournament ? { ...tournament } : null;
  }

  async findAll(): Promise<Tournament[]> {
    return Array.from(this.tournaments.values()).map(tournament => ({ ...tournament }));
  }

  async findByStatus(status: string): Promise<Tournament[]> {
    return Array.from(this.tournaments.values())
      .filter(tournament => tournament.status === status)
      .map(tournament => ({ ...tournament }));
  }

  async findByPlayerId(playerId: string): Promise<Tournament[]> {
    return Array.from(this.tournaments.values())
      .filter(tournament => tournament.players.includes(playerId))
      .map(tournament => ({ ...tournament }));
  }

  async update(tournament: Tournament): Promise<Tournament> {
    this.tournaments.set(tournament.id, { ...tournament });
    return tournament;
  }

  async delete(id: string): Promise<boolean> {
    return this.tournaments.delete(id);
  }
}
