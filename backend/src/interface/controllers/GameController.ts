import { FastifyRequest, FastifyReply } from 'fastify';
import { GameService } from '../../application/services/GameService.js';
import { Game, GameState } from '../../domain/entities/Game.js';
import { v4 as uuidv4 } from 'uuid';

export class GameController {
  constructor(private gameService: GameService) {}

  async createGame(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerIds } = request.body as { playerIds: string[] };

      if (!playerIds || !Array.isArray(playerIds) || playerIds.length < 2) {
        reply.code(400).send({ error: 'At least 2 player IDs are required' });
        return;
      }

      const game = await this.gameService.createGame({
        id: uuidv4(),
        players: playerIds,
        type: 'standard',
        status: 'waiting'
      });

      reply.code(201).send(game);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getGame(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const game = await this.gameService.getGame(id);

      if (!game) {
        reply.code(404).send({ error: `Game with id ${id} not found` });
        return;
      }

      reply.code(200).send(game);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getAllGames(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const games = await this.gameService.getAllGames();
      reply.code(200).send(games);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getGamesByPlayerId(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerId } = request.params as { playerId: string };
      const games = await this.gameService.getGamesByPlayerId(playerId);
      reply.code(200).send(games);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getActiveGamesByPlayerId(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerId } = request.params as { playerId: string };
      const games = await this.gameService.getActiveGamesByPlayerId(playerId);
      reply.code(200).send(games);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async startGame(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const game = await this.gameService.startGame(id);
      reply.code(200).send(game);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async updateGameState(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const state = request.body as Partial<GameState>;

      const game = await this.gameService.updateGameState(id, state);
      reply.code(200).send(game);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async updatePaddlePosition(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const { playerId, position } = request.body as { playerId: string, position: number };

      if (typeof position !== 'number') {
        reply.code(400).send({ error: 'Position must be a number' });
        return;
      }

      const game = await this.gameService.updatePaddlePosition(id, playerId, position);
      reply.code(200).send(game);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async updateScore(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const { playerId, increment } = request.body as { playerId: string, increment?: number };

      const game = await this.gameService.updateScore(id, playerId, increment);
      reply.code(200).send(game);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async endGame(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const { winnerId } = request.body as { winnerId: string };

      if (!winnerId) {
        reply.code(400).send({ error: 'Winner ID is required' });
        return;
      }

      const game = await this.gameService.endGame(id, winnerId);
      reply.code(200).send(game);
    } catch (error) {
      reply.code(400).send({ error: (error as Error).message });
    }
  }

  async deleteGame(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { id } = request.params as { id: string };
      const result = await this.gameService.deleteGame(id);

      if (!result) {
        reply.code(404).send({ error: `Game with id ${id} not found` });
        return;
      }

      reply.code(204).send();
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }
}
