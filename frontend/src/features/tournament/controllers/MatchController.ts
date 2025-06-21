import { api } from '@shared/utils/api.js';
import type { TournamentMatch } from '../types/index.js';

export class MatchController {
  async createGameForMatch(tournamentId: number, matchId: string): Promise<string | null> {
    return await api.createGameForMatch(tournamentId, matchId);
  }

  async setMatchResult(tournamentId: number, matchId: string, winnerId: number): Promise<boolean> {
    const success = await api.setMatchResult(tournamentId, matchId, winnerId);
    return success !== null;
  }

  async getMatches(tournamentId: number): Promise<TournamentMatch[]> {
    const matches = await api.getTournamentMatches(tournamentId);
    return matches || [];
  }
}
