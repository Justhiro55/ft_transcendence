import { api } from '@shared/utils/api.js';
import type { Tournament, Player } from '../types/index.js';

export class TournamentController {
  async registerPlayer(tournamentId: number, alias: string): Promise<Player | null> {
    return await api.registerPlayerForTournament(tournamentId, alias);
  }

  async removePlayer(tournamentId: number, playerId: number): Promise<boolean> {
    const success = await api.removePlayerFromTournament(tournamentId, playerId);
    return success !== null;
  }

  async startTournament(tournamentId: number): Promise<Tournament | null> {
    return await api.startTournament(tournamentId);
  }

  async getTournament(tournamentId: number): Promise<Tournament | null> {
    return await api.getTournamentById(tournamentId);
  }
}
