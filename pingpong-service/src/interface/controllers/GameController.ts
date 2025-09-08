import { FastifyRequest, FastifyReply } from 'fastify';
import { GameService } from '../../application/services/GameService.js';
import { GameEngineService } from '../../application/services/GameEngineService.js';
import { Game, GameState } from '../../domain/entities/Game.js';
import { v4 as uuidv4 } from 'uuid';

export class GameController {
  constructor(
    private gameService: GameService,
<<<<<<< HEAD
<<<<<<< HEAD
    private gameEngineService: GameEngineService,
=======
    private websocketBroadCaster: WebsockeBroadCaster
>>>>>>> 83a8cf8 (feat: game board of players participating in the same game is updated using websocket)
=======
    private gameEngineService: GameEngineService,
>>>>>>> 2ce4b55 (feat: implement remote(server side) pong)
  ) {}

  async createGame(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerIds } = request.body as { playerIds: string[] };

      if (!playerIds || !Array.isArray(playerIds) || playerIds.length < 2) {
        reply.code(400).send({ error: 'At least 2 player IDs are required' });
        return;
      }

      const game = await this.gameService.createGame({
        id: uuidv4(),
        players: playerIds.map(id => parseInt(id, 10)),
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
      const games = await this.gameService.getGamesByPlayerId(parseInt(playerId, 10));
      reply.code(200).send(games);
    } catch (error) {
      reply.code(500).send({ error: (error as Error).message });
    }
  }

  async getActiveGamesByPlayerId(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const { playerId } = request.params as { playerId: string };
      const games = await this.gameService.getActiveGamesByPlayerId(parseInt(playerId, 10));

      if (games.length === 0) {
        reply.code(404).send({
          message: 'No active games found',
          playerId: parseInt(playerId, 10),
          games: []
        });
        return;
      }

      reply.code(200).send(games[0]);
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
      const { state } = request.body as { state: Partial<GameState> };

      const game = await this.gameService.updateGameState(id, state);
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

      const game = await this.gameService.endGame(id, parseInt(winnerId, 10));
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

  async websocket(socket: any, req: FastifyRequest): Promise<void> {
    console.log('websocket connected')
    const { id } = req.params as { id: string };
    const user = req.user as { email: string };
    const email = user.email
    const connectionId = this.gameEngineService.connect(email, id, socket);

    socket.on('message', (message: any) => {
      this.gameEngineService.onMessage(message.toString(), connectionId);
    });

    const wsPingIntervalId = setInterval(() => {
      socket.ping();
    }, 2000)

    socket.on('close', () => {
      console.log('connection closed');
      this.gameEngineService.disconnect(connectionId);
      clearInterval(wsPingIntervalId);
    })
  }
}
