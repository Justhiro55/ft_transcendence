import { PongGame } from '@features/game/components/PongGame.js';
import type { GameState } from '@features/game/components/PongGame.js';
import type { TournamentMatch } from '../types/index.js';
import { TournamentService } from './TournamentService.js';

export class GameManager {
  private pongGame: PongGame | null = null;
  private tournamentService: TournamentService;

  constructor() {
    this.tournamentService = new TournamentService();
  }

  createGame(
    match: TournamentMatch,
    gameId: string,
    callbacks: {
      onGameEnd: () => void;
      onGameComplete: (winnerId: number) => Promise<void>;
      onGameStateUpdate: (gameState: GameState) => Promise<void>;
    }
  ): PongGame {
    const p1 = match.players[0];
    const p2 = match.players[1];
    const { p1Score, p2Score } = this.tournamentService.getInitialScores(match);

    this.pongGame = new PongGame({
      player1Name: p1.alias,
      player2Name: p2.alias,
      player1Color: 'blue',
      player2Color: 'red',
      winningScore: 5,
      initialPlayer1Score: p1Score,
      initialPlayer2Score: p2Score,
      player1Id: p1.id,
      player2Id: p2.id,
      showControls: true,
      showResetButton: false,
      gameId: gameId,
      onGameEnd: callbacks.onGameEnd,
      onGameComplete: callbacks.onGameComplete,
      onGameStateUpdate: callbacks.onGameStateUpdate
    });

    return this.pongGame;
  }

  startGame(): void {
    if (this.pongGame) {
      setTimeout(() => {
        this.pongGame?.startGame();
      }, 500);
    }
  }

  getCurrentGame(): PongGame | null {
    return this.pongGame;
  }

  getScores(): { left: number; right: number } {
    return this.pongGame ? this.pongGame.getScores() : { left: 0, right: 0 };
  }

  getPlayerIds(): { player1Id: number | null; player2Id: number | null } {
    return {
      player1Id: this.pongGame?.getPlayer1Id() || null,
      player2Id: this.pongGame?.getPlayer2Id() || null
    };
  }

  validateGameEnd(): { isValid: boolean; error?: string } {
    const scores = this.getScores();
    return this.tournamentService.validateGameEnd(scores.left, scores.right);
  }

  determineWinner(): number | null {
    if (!this.pongGame) return null;

    const scores = this.getScores();
    const { player1Id, player2Id } = this.getPlayerIds();

    if (!player1Id || !player2Id) return null;

    if (scores.left === scores.right) return null;

    return scores.left > scores.right ? player1Id : player2Id;
  }

  destroy(): void {
    if (this.pongGame) {
      this.pongGame.destroy();
      this.pongGame = null;
    }
  }
}
