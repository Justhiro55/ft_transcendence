import { FastifyInstance } from 'fastify';
import { TournamentController } from '../controllers/TournamentController.js';
import { TournamentService } from '../../application/services/TournamentService.js';
import { SqliteTournamentRepository } from '../../infrastructure/repositories/SqliteTournamentRepository.js';
import { SqlitePlayerRepository } from '../../infrastructure/repositories/SqlitePlayerRepository.js';
import { GameService } from '../../application/services/GameService.js';
import { SqliteGameRepository } from '../../infrastructure/repositories/SqliteGameRepository.js';

// Create instances for DI
const tournamentRepository = new SqliteTournamentRepository();
const playerRepository = new SqlitePlayerRepository();
const gameRepository = new SqliteGameRepository();
const gameService = new GameService(gameRepository);
const tournamentService = new TournamentService(tournamentRepository, gameService);
const tournamentController = new TournamentController(tournamentService);

// Define validation schemas
const createTournamentSchema = {
  description: 'Create a new tournament',
  tags: ['tournaments'],
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', minLength: 1 }
    }
  },
  response: {
    201: {
      description: 'Tournament created successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
        status: { type: 'string', enum: ['registration', 'ongoing', 'finished'] },
        players: {
          type: 'array',
          items: { type: 'string' }
        },
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              gameId: { type: 'string', nullable: true },
              round: { type: 'number' },
              playerIds: {
                type: 'array',
                items: { type: 'string' }
              },
              winnerId: { type: 'string', nullable: true },
              nextMatchId: { type: 'string', nullable: true }
            }
          }
        },
        currentRound: { type: 'number' },
        winnerId: { type: 'string', nullable: true }
      }
    }
  }
};

const idParamSchema = {
  description: 'Get tournament by ID',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament details',
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        status: { type: 'string', enum: ['registration', 'ongoing', 'finished'] },
        players: {
          type: 'array',
          items: { type: 'string' }
        },
        currentRound: { type: 'number' }
      }
    }
  }
};

const playerIdParamSchema = {
  description: 'Get tournaments by player ID',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'List of tournaments for the player',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          status: { type: 'string' }
        }
      }
    }
  }
};

const statusParamSchema = {
  description: 'Get tournaments by status',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['status'],
    properties: {
      status: { type: 'string', enum: ['registration', 'ongoing', 'finished'] }
    }
  },
  response: {
    200: {
      description: 'List of tournaments with specified status',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          status: { type: 'string' }
        }
      }
    }
  }
};

const playerSchema = {
  description: 'Player operations for tournament',
  tags: ['tournaments'],
  body: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament details after player operation',
      type: 'object',
      properties: {
        id: { type: 'string' },
        players: {
          type: 'array',
          items: { type: 'string' }
        }
      }
    }
  }
};

const matchIdParamSchema = {
  description: 'Match operations within tournament',
  tags: ['tournaments'],
  params: {
    type: 'object',
    required: ['id', 'matchId'],
    properties: {
      id: { type: 'string' },
      matchId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament details after match operation',
      type: 'object',
      properties: {
        id: { type: 'string' },
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              gameId: { type: 'string', nullable: true }
            }
          }
        }
      }
    }
  }
};

const winnerSchema = {
  description: 'Set match result with winner',
  tags: ['tournaments'],
  body: {
    type: 'object',
    required: ['winnerId'],
    properties: {
      winnerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament details after setting match result',
      type: 'object',
      properties: {
        id: { type: 'string' },
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              winnerId: { type: 'string' }
            }
          }
        }
      }
    }
  }
};

export default async function tournamentRoutes(fastify: FastifyInstance): Promise<void> {
  // Create tournament
  fastify.post('/', { schema: createTournamentSchema }, tournamentController.createTournament.bind(tournamentController));

  // Get all tournaments
  fastify.get('/', {
    schema: {
      description: 'Get all tournaments',
      tags: ['tournaments'],
      response: {
        200: {
          description: 'List of all tournaments',
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              status: { type: 'string' }
            }
          }
        }
      }
    }
  }, tournamentController.getAllTournaments.bind(tournamentController));

  // Get tournament by ID
  fastify.get('/:id', { schema: idParamSchema }, tournamentController.getTournament.bind(tournamentController));

  // Get tournaments by status
  fastify.get('/status/:status', { schema: statusParamSchema }, tournamentController.getTournamentsByStatus.bind(tournamentController));

  // Get tournaments by player ID (keeping the route to match the URL structure)
  fastify.get('/players/:playerId', { schema: playerIdParamSchema }, tournamentController.getTournamentsByPlayerId.bind(tournamentController));

  // Add player to tournament
  fastify.post('/:id/players', { schema: { ...idParamSchema, ...playerSchema } }, tournamentController.addPlayerToTournament.bind(tournamentController));

  // Remove player from tournament
  fastify.delete('/:id/players', { schema: { ...idParamSchema, ...playerSchema } }, tournamentController.removePlayerFromTournament.bind(tournamentController));

  // Start tournament
  fastify.post('/:id/start', { schema: idParamSchema }, tournamentController.startTournament.bind(tournamentController));

  // Create game for match
  fastify.post('/:id/matches/:matchId/game', { schema: matchIdParamSchema }, tournamentController.createGameForMatch.bind(tournamentController));

  // Set match result
  fastify.post('/:id/matches/:matchId/result', { schema: { ...matchIdParamSchema, ...winnerSchema } }, tournamentController.setMatchResult.bind(tournamentController));

  // Get current round matches
  fastify.get('/:id/current-round', { schema: idParamSchema }, tournamentController.getCurrentRoundMatches.bind(tournamentController));

  // Delete tournament
  fastify.delete('/:id', { schema: idParamSchema }, tournamentController.deleteTournament.bind(tournamentController));
}
