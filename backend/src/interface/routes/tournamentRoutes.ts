import { FastifyInstance } from 'fastify';
import { TournamentController } from '../controllers/TournamentController.js';
import { TournamentService } from '../../application/services/TournamentService.js';
import { PrismaTournamentRepository } from '../../infrastructure/repositories/PrismaTournamentRepository.js';
import { PrismaPlayerRepository } from '../../infrastructure/repositories/PrismaPlayerRepository.js';
import { GameService } from '../../application/services/GameService.js';
import { PrismaGameRepository } from '../../infrastructure/repositories/PrismaGameRepository.js';
import { prisma } from '../../infrastructure/database/prisma/index.js';

const tournamentRepository = new PrismaTournamentRepository(prisma);
const playerRepository = new PrismaPlayerRepository(prisma);
const gameRepository = new PrismaGameRepository(prisma);
const gameService = new GameService(gameRepository);
const tournamentService = new TournamentService(tournamentRepository, gameService);
const tournamentController = new TournamentController(tournamentService);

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
        id: { type: 'number' },
        name: { type: 'string' },
        status: { type: 'string' }
      }
    },
    400: {
      description: 'Invalid request',
      type: 'object',
      properties: {
        error: { type: 'string' }
      }
    }
  }
};

const idParam = {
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
        id: { type: 'number' },
        name: { type: 'string' },
        status: { type: 'string' },
        players: {
          type: 'array',
          items: { type: 'number' }
        },
        matches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              round: { type: 'number' },
              playerIds: {
                type: 'array',
                items: { type: 'number' }
              },
              winnerId: { type: 'number' },
              status: { type: 'string' }
            }
          }
        },
        currentRound: { type: 'number' }
      }
    },
    404: {
      description: 'Tournament not found',
      type: 'object',
      properties: {
        error: { type: 'string' }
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
          id: { type: 'number' },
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
          id: { type: 'number' },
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
        id: { type: 'number' },
        players: {
          type: 'array',
          items: { type: 'number' }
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
      id: { type: 'number' },
      matchId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Tournament details after match operation',
      type: 'object',
      properties: {
        id: { type: 'number' },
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
                items: { type: 'number' }
              },
              winnerId: { type: 'number', nullable: true },
              nextMatchId: { type: 'string', nullable: true },
              gameDetails: {
                type: 'object',
                nullable: true,
                properties: {
                  id: { type: 'string' },
                  status: { type: 'string' },
                  state: {
                    type: 'object',
                    properties: {
                      players: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            id: { type: 'number' },
                            score: { type: 'number' }
                          }
                        }
                      },
                      ball: {
                        type: 'object',
                        properties: {
                          x: { type: 'number' },
                          y: { type: 'number' },
                          velocityX: { type: 'number' },
                          velocityY: { type: 'number' }
                        }
                      },
                      lastUpdate: { type: 'string', format: 'date-time' }
                    }
                  }
                }
              }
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
      winnerId: { type: 'number' }
    }
  },
  response: {
    200: {
      description: 'Tournament details after setting match result',
      type: 'object',
      properties: {
        message: { type: 'string' },
        tournamentId: { type: 'number' },
        matchId: { type: 'string' },
        winnerId: { type: 'number' }
      }
    }
  }
};

export default async function tournamentRoutes(fastify: FastifyInstance): Promise<void> {
  // Tournament management
  fastify.post('/', { schema: createTournamentSchema }, tournamentController.createTournament.bind(tournamentController));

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
              id: { type: 'number' },
              name: { type: 'string' },
              status: { type: 'string' }
            }
          }
        }
      }
    }
  }, tournamentController.getAllTournaments.bind(tournamentController));

  fastify.get('/:id', { schema: idParam }, tournamentController.getTournament.bind(tournamentController));

  fastify.delete('/:id', {
    schema: {
      description: 'Delete a tournament',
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
          description: 'Tournament deleted successfully',
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' }
          }
        },
        404: {
          description: 'Tournament not found',
          type: 'object',
          properties: {
            error: { type: 'string' }
          }
        }
      }
    }
  }, tournamentController.deleteTournament.bind(tournamentController));

  // Filter tournaments
  fastify.get('/status/:status', {
    schema: {
      description: 'Get tournaments by status',
      tags: ['tournaments'],
      params: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['registration', 'ongoing', 'finished'] }
        }
      }
    }
  }, tournamentController.getTournamentsByStatus.bind(tournamentController));

  fastify.get('/players/:playerId', {
    schema: {
      description: 'Get tournaments by player ID',
      tags: ['tournaments'],
      params: {
        type: 'object',
        required: ['playerId'],
        properties: {
          playerId: { type: 'string' }
        }
      }
    }
  }, tournamentController.getTournamentsByPlayerId.bind(tournamentController));

  // Player management in tournaments
  fastify.post('/:id/players', {
    schema: {
      description: 'Add a player to a tournament',
      tags: ['tournaments'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' }
        }
      },
      body: {
        type: 'object',
        required: ['playerId'],
        properties: {
          playerId: { type: 'string' }
        }
      },
      response: {
        200: {
          description: 'Player added successfully',
          type: 'object',
          properties: {
            message: { type: 'string' },
            tournamentId: { type: 'number' },
            playerId: { type: 'number' }
          }
        }
      }
    }
  }, tournamentController.addPlayerToTournament.bind(tournamentController));

  fastify.delete('/:id/players', {
    schema: {
      description: 'Remove a player from a tournament',
      tags: ['tournaments'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' }
        }
      },
      body: {
        type: 'object',
        required: ['playerId'],
        properties: {
          playerId: { type: 'string' }
        }
      }
    }
  }, tournamentController.removePlayerFromTournament.bind(tournamentController));

  // Tournament flow control
  fastify.post('/:id/start', {
    schema: {
      description: 'Start a tournament',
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
          description: 'Tournament started successfully',
          type: 'object',
          properties: {
            message: { type: 'string' },
            tournamentId: { type: 'number' },
            status: { type: 'string' }
          }
        }
      }
    }
  }, tournamentController.startTournament.bind(tournamentController));

  // Integrated matchmaking endpoints
  fastify.get('/:id/matches/next', {
    schema: {
      description: 'Get the next match to be played',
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
          description: 'Next match information',
          type: 'object',
          properties: {
            match: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                round: { type: 'number' },
                playerIds: { type: 'array', items: { type: 'number' } },
                status: { type: 'string' }
              }
            },
            players: { type: 'array', items: { type: 'number' } }
          }
        }
      }
    }
  }, tournamentController.getNextMatch.bind(tournamentController));

  fastify.get('/:id/current-round', {
    schema: {
      description: 'Get all matches for the current round',
      tags: ['tournaments'],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' }
        }
      }
    }
  }, tournamentController.getCurrentRoundMatches.bind(tournamentController));

  fastify.get('/:id/matchmaking/announce', {
    schema: {
      description: 'Get tournament matchmaking announcement',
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
          description: 'Tournament matchmaking announcement',
          type: 'object',
          properties: {
            currentMatches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  round: { type: 'number' },
                  playerIds: { type: 'array', items: { type: 'number' } },
                  status: { type: 'string' }
                }
              }
            },
            nextMatches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  round: { type: 'number' },
                  playerIds: { type: 'array', items: { type: 'number' } },
                  status: { type: 'string' }
                }
              }
            },
            round: { type: 'number' },
            totalRounds: { type: 'number' }
          }
        }
      }
    }
  }, tournamentController.announceTournamentMatches.bind(tournamentController));

  // Match management
  fastify.post('/:id/matches/:matchId/game', {
    schema: {
      description: 'Create a game for a match',
      tags: ['tournaments'],
      params: {
        type: 'object',
        required: ['id', 'matchId'],
        properties: {
          id: { type: 'string' },
          matchId: { type: 'string' }
        }
      }
    }
  }, tournamentController.createGameForMatch.bind(tournamentController));

  fastify.post('/:id/matches/:matchId/result', {
    schema: {
      description: 'Record match result',
      tags: ['tournaments'],
      params: {
        type: 'object',
        required: ['id', 'matchId'],
        properties: {
          id: { type: 'string' },
          matchId: { type: 'string' }
        }
      },
      body: {
        type: 'object',
        required: ['winnerId'],
        properties: {
          winnerId: { type: 'string' }
        }
      }
    }
  }, tournamentController.setMatchResult.bind(tournamentController));
}
