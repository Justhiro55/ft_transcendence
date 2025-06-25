import { api } from '@shared/utils/api.js';
import { Player, TournamentInfo, TournamentMatch } from '../types/index.js';
import { GameState } from '@features/game/types/index.js';

export class TournamentService {
  private tournament: (TournamentInfo & { matches?: TournamentMatch[] }) | null = null;

  constructor(tournament?: TournamentInfo & { matches?: TournamentMatch[] }) {
    if (tournament) {
      this.tournament = tournament;
    }
  }

  public setTournament(tournament: TournamentInfo & { matches?: TournamentMatch[] }): void {
    this.tournament = tournament;
  }

  async createGameForMatch(tournamentId: number, matchId: string): Promise<string | null> {
    try {
      const response = await api.createGameForMatch(tournamentId, matchId);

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
      if (!api) {
        throw new Error('Api not initialized');
      }
      await api.updateGameState(gameId, gameState);
    } catch (error) {
      console.error('Failed to update game state:', error);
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

  async updatePlayerScore(player: Player, newScore: number): Promise<void> {
    if (!this.tournament || !this.tournament.matches) return;

    const match = this.tournament.matches.find(
      (m: TournamentMatch) => m.players.some(p => p.id === player.id) && m.status === 'in_progress'
    );
    if (match?.game?.state) {
      const gameState = match.game.state;
      const playerIndex = match.game.player1Id === player.id.toString() ? 0 : 1;
      gameState.players[playerIndex].score = newScore;
      await this.updateGameState(match.game.id, gameState);
    }
  }

  validatePlayer(player: Player): { isValid: boolean; message?: string } {
    if (!player.alias || player.alias.trim().length < 3) {
      return { isValid: false, message: 'Alias must be at least 3 characters long.' };
    }
    return { isValid: true };
  }

  public getGameStateForPlayer(player: Player): GameState | undefined {
    if (!this.tournament || !this.tournament.matches) return undefined;

    const match = this.tournament.matches.find(
      (m: TournamentMatch) => m.players.some(p => p.id === player.id) && m.status === 'in_progress'
    );
    return match?.game?.state;
  }
}
