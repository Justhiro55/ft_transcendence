import { FastifyRequest, FastifyReply } from 'fastify';
import { Player, PlayerProps } from '../../domain/entities/Player';
import { getPlayerRepository } from '../repositories';
import { Alias } from '../../domain/value-objects/Alias';

export class PlayerController {
  async registerPlayer(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { alias } = request.body as { alias: string };

      // Validate input
      if (!alias || alias.trim() === '') {
        return reply.status(400).send({ error: 'Invalid alias. Alias must not be empty.' });
      }

      try {
        const playerRepository = getPlayerRepository();

        // Create Alias value object
        const aliasObject = new Alias(alias);

        // Create new player
        const playerProps: PlayerProps = {
          alias: aliasObject,
          isTwoFactorEnabled: false
        };

        const player = new Player(playerProps);
        await playerRepository.save(player);

        return reply.status(201).send({
          message: 'Player registered successfully',
          alias: player.alias.getValue(),
          id: player.id
        });
      } catch (error: any) {
        if (error.message.includes('Invalid alias format')) {
          return reply.status(400).send({ error: error.message });
        }
        throw error;
      }
    } catch (error) {
      console.error('Error in registerPlayer:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  }

  async getPlayerById(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const playerId = parseInt(id, 10);

      if (isNaN(playerId)) {
        return reply.status(400).send({ error: 'Invalid player ID' });
      }

      const playerRepository = getPlayerRepository();
      const player = await playerRepository.findById(playerId);

      if (!player) {
        return reply.status(404).send({ error: 'Player not found' });
      }

      return reply.status(200).send({
        id: player.id,
        alias: player.alias.getValue(),
        isTwoFactorEnabled: player.isTwoFactorEnabled
      });
    } catch (error) {
      console.error('Error in getPlayerById:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  }
}
