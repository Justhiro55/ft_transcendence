import { api } from '@shared/utils/api.js';
import type { TournamentMatch } from '../types/index.js';
import type { GameState } from '@features/game/components/PongGame.js';

export class TournamentService {
  async createGameForMatch(tournamentId: number, matchId: string): Promise<string | null> {
    try {
      const response = await api.createGameForTournamentMatch(tournamentId, matchId);

      if (!response) {
        return null;
      }

      const gameId = (response.game as { id: string })?.id || (response.match as { gameId: string })?.gameId;

      if (!gameId) {
        console.error('No gameId found in response:', response);
        return null;
      }

      await api.startGame(gameId);
      return gameId;
    } catch (error) {
      console.error('Error creating/starting game:', error);
      return null;
    }
  }

  async updateGameState(gameId: string, gameState: GameState): Promise<void> {
    try {
      await api.updateGameState(gameId, gameState);
    } catch (error) {
      console.error('Error updating game state:', error);
    }
  }

  determineWinner(match: TournamentMatch, gameState: GameState): number | null {
    const p1 = match.players[0];
    const p2 = match.players[1];

    if (!gameState.players || !Array.isArray(gameState.players)) {
      return null;
    }

    const p1Score = (gameState.players as Array<{ id: number; score: number | string }>).find(p => p.id === p1.id)?.score ?? 0;
    const p2Score = (gameState.players as Array<{ id: number; score: number | string }>).find(p => p.id === p2.id)?.score ?? 0;

    const p1NumericScore = Number(p1Score);
    const p2NumericScore = Number(p2Score);

    if (p1NumericScore === p2NumericScore) {
      return null;
    }

    return p1NumericScore > p2NumericScore ? p1.id : p2.id;
  }

  getInitialScores(match: TournamentMatch): { p1Score: number; p2Score: number } {
    const p1 = match.players[0];
    const p2 = match.players[1];

    let p1Score = 0;
    let p2Score = 0;

    if (match.game?.state?.players) {
      const gameState = match.game.state as GameState;
      const p1GameScore = (gameState.players as Array<{ id: number; score: number | string }>).find(p => p.id === p1.id)?.score ?? 0;
      const p2GameScore = (gameState.players as Array<{ id: number; score: number | string }>).find(p => p.id === p2.id)?.score ?? 0;

      p1Score = Number(p1GameScore);
      p2Score = Number(p2GameScore);
    }

    return { p1Score, p2Score };
  }

  validateGameEnd(p1Score: number, p2Score: number): { isValid: boolean; error?: string } {
    if (p1Score === p2Score) {
      return {
        isValid: false,
        error: 'Cannot end game with a tie score! Continue playing to determine a winner.'
      };
    }

    return { isValid: true };
  }
}
