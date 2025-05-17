import { FastifyRequest, FastifyReply } from 'fastify';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import { getPlayerRepository } from '../repositories/index.js';
import { Alias } from '../../domain/value-objects/Alias.js';

export class PlayerController {
  async registerPlayer(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { alias } = request.body as { alias: string };

      if (!alias || alias.trim() === '') {
        return reply.status(400).send({ error: 'Invalid alias. Alias must not be empty.' });
      }

      try {
        const playerRepository = getPlayerRepository();

        const aliasObject = new Alias(alias);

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

  async getAllPlayers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const playerRepository = getPlayerRepository();
      const players = await playerRepository.findAll();

      return reply.status(200).send(
        players.map(player => ({
          id: player.id,
          alias: player.alias.getValue(),
          isTwoFactorEnabled: player.isTwoFactorEnabled
        }))
      );
    } catch (error) {
      console.error('Error in getAllPlayers:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  }

  async updatePlayer(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { id } = request.params as { id: string };
      const playerId = parseInt(id, 10);
      const { alias, isTwoFactorEnabled } = request.body as { alias?: string; isTwoFactorEnabled?: boolean };

      if (isNaN(playerId)) {
        return reply.status(400).send({ error: 'Invalid player ID' });
      }

      const playerRepository = getPlayerRepository();
      const player = await playerRepository.findById(playerId);

      if (!player) {
        return reply.status(404).send({ error: 'Player not found' });
      }

      if (alias !== undefined) {
        try {
          player.alias = new Alias(alias);
        } catch (error: any) {
          return reply.status(400).send({ error: error.message });
        }
      }

      if (isTwoFactorEnabled !== undefined) {
        player.isTwoFactorEnabled = isTwoFactorEnabled;
      }

      await playerRepository.save(player);

      return reply.status(200).send({
        id: player.id,
        alias: player.alias.getValue(),
        isTwoFactorEnabled: player.isTwoFactorEnabled,
        message: 'Player updated successfully'
      });
    } catch (error) {
      console.error('Error in updatePlayer:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  }

  async deletePlayer(request: FastifyRequest, reply: FastifyReply) {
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

      await playerRepository.delete(playerId);

      return reply.status(200).send({
        message: 'Player deleted successfully',
        id: playerId
      });
    } catch (error) {
      console.error('Error in deletePlayer:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  }
}
