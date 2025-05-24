import { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';
import { Player, PlayerProps } from '../../domain/entities/Player.js';
import { getPlayerRepository } from '../repositories/index.js';
import { Alias } from '../../domain/value-objects/Alias.js';
import { AuthService } from '../../application/services/AuthService.js';
import { FastifyJwtService } from '../../infrastructure/services/FastifyJwtService.js';
import { PlayerRepository } from '../../application/ports/PlayerRepository.js';

export class PlayerController {
  private authService: AuthService;
  private jwtService: FastifyJwtService;
  private playerRepository: PlayerRepository;

  constructor(fastify: FastifyInstance) {
    this.authService = new AuthService();
    this.jwtService = new FastifyJwtService(fastify); // Pass fastify instance
    this.playerRepository = getPlayerRepository();
  }

  async register(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { alias, password } = request.body as { alias: string; password?: string };

      if (!alias || alias.trim() === '') {
        return reply.status(400).send({ error: 'Alias must not be empty.' });
      }
      if (!password) {
        return reply.status(400).send({ error: 'Password is required.' });
      }
      // Add password strength validation if needed

      const existingPlayer = await this.playerRepository.findByAlias(new Alias(alias));
      if (existingPlayer) {
        return reply.status(409).send({ error: 'Alias already exists.'});
      }

      const passwordHash = await this.authService.hashPassword(password);
        const aliasObject = new Alias(alias);

        const playerProps: PlayerProps = {
          alias: aliasObject,
        passwordHash: passwordHash,
          isTwoFactorEnabled: false
        };

        const player = new Player(playerProps);
      await this.playerRepository.save(player);

        return reply.status(201).send({
          message: 'Player registered successfully',
          alias: player.alias.getValue(),
          id: player.id
        });
      } catch (error: any) {
        if (error.message.includes('Invalid alias format')) {
          return reply.status(400).send({ error: error.message });
        }
      console.error('Error in register:', error);
      return reply.status(500).send({ error: 'Internal server error' });
      }
  }

  async login(request: FastifyRequest, reply: FastifyReply) {
    try {
      const { alias, password } = request.body as { alias: string; password?: string };

      if (!alias || !password) {
        return reply.status(400).send({ error: 'Alias and password are required.' });
      }

      const aliasObject = new Alias(alias);
      const player = await this.playerRepository.findByAlias(aliasObject);

      if (!player || !player.passwordHash) {
        return reply.status(401).send({ error: 'Invalid alias or password.' });
      }

      const isPasswordValid = await this.authService.comparePassword(password, player.passwordHash);

      if (!isPasswordValid) {
        return reply.status(401).send({ error: 'Invalid alias or password.' });
      }

      const token = this.jwtService.sign({
        id: player.id,
        alias: player.alias.getValue(),
        isTwoFactorEnabled: player.isTwoFactorEnabled
      });

      return reply.status(200).send({ token });

    } catch (error: any) {
      if (error.message.includes('Invalid alias format')) {
        return reply.status(400).send({ error: error.message });
      }
      console.error('Error in login:', error);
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

      const player = await this.playerRepository.findById(playerId);

      if (!player) {
        return reply.status(404).send({ error: 'Player not found' });
      }

      return reply.status(200).send({
        id: player.id,
        alias: player.alias.getValue(),
        isTwoFactorEnabled: player.isTwoFactorEnabled
        // Do not send passwordHash
      });
    } catch (error) {
      console.error('Error in getPlayerById:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  }

  async getAllPlayers(request: FastifyRequest, reply: FastifyReply) {
    try {
      const players = await this.playerRepository.findAll();

      return reply.status(200).send(
        players.map(player => ({
          id: player.id,
          alias: player.alias.getValue(),
          isTwoFactorEnabled: player.isTwoFactorEnabled
          // Do not send passwordHash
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
      // For password updates, a separate endpoint/logic would be better
      const { alias, isTwoFactorEnabled } = request.body as { alias?: string; isTwoFactorEnabled?: boolean };

      if (isNaN(playerId)) {
        return reply.status(400).send({ error: 'Invalid player ID' });
      }

      const player = await this.playerRepository.findById(playerId);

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

      // Note: Password updates should be handled via a specific method, e.g., changePassword
      // that requires current password for security.

      await this.playerRepository.save(player);

      return reply.status(200).send({
        id: player.id,
        alias: player.alias.getValue(),
        isTwoFactorEnabled: player.isTwoFactorEnabled,
        message: 'Player updated successfully'
        // Do not send passwordHash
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

      const player = await this.playerRepository.findById(playerId);

      if (!player) {
        return reply.status(404).send({ error: 'Player not found' });
      }

      await this.playerRepository.delete(playerId);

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
