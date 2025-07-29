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
    reply.code(410).send({
      error: 'Direct player creation is deprecated',
      message: 'Players should be created per tournament. Use POST /tournaments/:id/players/register instead.'
    });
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
    reply.code(410).send({
      error: 'Direct player listing is deprecated',
      message: 'Players are now tournament-specific. Use GET /tournaments/:id/players to get players for a specific tournament.'
    });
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
