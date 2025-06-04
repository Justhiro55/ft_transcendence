import { FastifyRequest, FastifyReply } from 'fastify';
import { PlayerService } from '../../application/services/PlayerService.js';

interface CreatePlayerBody {
  alias: string;
}

interface UpdatePlayerBody {
  alias?: string;
}

export class PlayerController {
  constructor(private playerService: PlayerService) {}

  async createPlayer(request: FastifyRequest<{ Body: CreatePlayerBody }>, reply: FastifyReply) {
    try {
      const { alias } = request.body;
      const userId = (request as any).user.id;

      const player = await this.playerService.createPlayer(userId, alias);

      reply.code(201).send({
        message: 'Player created successfully',
        player: {
          id: player.id,
          alias: player.alias.getValue(),
          userId: player.userId
        }
      });
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        reply.code(409).send({ error: 'Player with this alias already exists' });
      } else {
        reply.code(400).send({ error: error.message });
      }
    }
  }

  async getPlayerById(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const player = await this.playerService.getPlayerById(parseInt(id, 10));

      reply.send({
        id: player.id,
        alias: player.alias.getValue(),
        userId: player.userId
      });
    } catch (error: any) {
      reply.code(404).send({ error: 'Player not found' });
    }
  }

  async getAllPlayers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const players = await this.playerService.getAllPlayers();

      reply.send(players.map(player => ({
          id: player.id,
        alias: player.alias.getValue(),
        userId: player.userId
      })));
    } catch (error: any) {
      reply.code(400).send({ error: error.message });
    }
  }

  async updatePlayer(request: FastifyRequest<{ Body: UpdatePlayerBody }>, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const { alias } = request.body;
      const userId = (request as any).user.id;

      const player = await this.playerService.updatePlayer(parseInt(id, 10), userId, { alias });

      reply.send({
        id: player.id,
        alias: player.alias.getValue(),
        userId: player.userId,
        message: 'Player updated successfully'
      });
    } catch (error: any) {
      if (error.message.includes('not found')) {
        reply.code(404).send({ error: 'Player not found' });
      } else if (error.message.includes('Access denied')) {
        reply.code(403).send({ error: error.message });
      } else {
        reply.code(400).send({ error: error.message });
      }
    }
  }

  async deletePlayer(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const userId = (request as any).user.id;

      await this.playerService.deletePlayer(parseInt(id, 10), userId);

      reply.send({
        message: 'Player deleted successfully',
        id: parseInt(id, 10)
      });
    } catch (error: any) {
      if (error.message.includes('not found')) {
        reply.code(404).send({ error: 'Player not found' });
      } else if (error.message.includes('Access denied')) {
        reply.code(403).send({ error: error.message });
      } else {
        reply.code(400).send({ error: error.message });
      }
    }
  }
}
