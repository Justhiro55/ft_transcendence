import { api } from '@shared/utils/api.js';

interface Game {
  id: string;
  player1Id: string;
  player2Id: string;
  player1Score: number;
  player2Score: number;
  status: string;
  createdAt: string;
}

export class GameController {
  async createGame(player1Id: string, player2Id: string): Promise<Game | null> {
    return await api.createGame(player1Id, player2Id);
  }

  async startGame(gameId: string): Promise<boolean> {
    return await api.startGame(gameId);
  }

  async getGameById(gameId: string): Promise<Record<string, unknown> | null> {
    return await api.getGameById(gameId);
  }

  async updateGameState(gameId: string, state: Record<string, unknown>): Promise<boolean> {
    return await api.updateGameState(gameId, state);
  }

  async endGame(gameId: string, winnerId: number): Promise<boolean> {
    return await api.endGame(gameId, winnerId);
  }

  async getAllGames(): Promise<Game[]> {
    return await api.getAllGames();
  }
}
