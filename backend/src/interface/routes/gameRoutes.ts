import { FastifyInstance } from 'fastify';
import { GameController } from '../controllers/GameController.js';
import { GameService } from '../../application/services/GameService.js';
import { SqliteGameRepository } from '../../infrastructure/repositories/SqliteGameRepository.js';

const gameRepository = new SqliteGameRepository();
const gameService = new GameService(gameRepository);
const gameController = new GameController(gameService);

const createGameSchema = {
  description: 'Create a new game with specified players',
  tags: ['games'],
  body: {
    type: 'object',
    required: ['playerIds'],
    properties: {
      playerIds: {
        type: 'array',
        items: { type: 'number' },
        minItems: 2
      }
    }
  },
  response: {
    201: {
      description: 'Game created successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
        status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
        players: {
          type: 'array',
          items: { type: 'number' }
        },
        winner: { type: 'number', nullable: true },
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
};

const updateScoreSchema = {
  description: 'Update score for a player in a game',
  tags: ['games'],
  body: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' },
      increment: { type: 'number', default: 1 }
    }
  },
  response: {
    200: {
      description: 'Score updated successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string' }
      }
    }
  }
};

const endGameSchema = {
  description: 'End a game and set the winner',
  tags: ['games'],
  body: {
    type: 'object',
    required: ['winnerId'],
    properties: {
      winnerId: { type: 'number' }
    }
  },
  response: {
    200: {
      description: 'Game ended successfully',
      type: 'object',
      properties: {
        id: { type: 'string' },
        status: { type: 'string', enum: ['finished'] },
        winner: { type: 'number' }
      }
    }
  }
};

const idParamSchema = {
  description: 'Get game by ID',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'Game details',
      type: 'object',
      properties: {
        id: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
        status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
        players: {
          type: 'array',
          items: { type: 'string' }
        },
        winner: { type: 'string', nullable: true }
      }
    }
  }
};

const playerIdParamSchema = {
  description: 'Get games by player ID',
  tags: ['games'],
  params: {
    type: 'object',
    required: ['playerId'],
    properties: {
      playerId: { type: 'string' }
    }
  },
  response: {
    200: {
      description: 'List of games for the player',
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['waiting', 'playing', 'finished'] }
        }
      }
    }
  }
};

export default async function gameRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.post('/', { schema: createGameSchema }, gameController.createGame.bind(gameController));

  fastify.get('/', {
    schema: {
      description: 'Get all games',
      tags: ['games'],
      response: {
        200: {
          description: 'List of all games',
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string' }
            }
          }
        }
      }
    }
  }, gameController.getAllGames.bind(gameController));

  fastify.get('/:id', { schema: idParamSchema }, gameController.getGame.bind(gameController));

  fastify.get('/players/:playerId', {
    schema: {
      description: 'Get games by player ID',
      tags: ['games'],
      params: {
        type: 'object',
        required: ['playerId'],
        properties: {
          playerId: { type: 'string' }
        }
      },
      response: {
        200: {
          description: 'List of games for the player',
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: { type: 'string' }
            }
          }
        }
      }
    }
  }, gameController.getGamesByPlayerId.bind(gameController));

  fastify.get('/players/:playerId/active', {
    schema: {
      description: 'Get active game for player',
      tags: ['games'],
      params: {
        type: 'object',
        required: ['playerId'],
        properties: {
          playerId: { type: 'string' }
        }
      },
      response: {
        200: {
          description: 'Active game for the player',
          type: 'object',
          properties: {
            id: { type: 'string' },
            status: { type: 'string' },
            players: {
              type: 'array',
              items: { type: 'number' }
            }
          }
        },
        404: {
          description: 'No active game found',
          type: 'object',
          properties: {
            message: { type: 'string' },
            playerId: { type: 'number' },
            games: {
              type: 'array',
              items: {},
              default: []
            }
          }
        }
      }
    }
  }, gameController.getActiveGamesByPlayerId.bind(gameController));

  fastify.delete('/:id', { schema: idParamSchema }, gameController.deleteGame.bind(gameController));

  fastify.post('/:id/start', {
    schema: {
      description: 'Start a game',
      tags: ['games'],
      params: idParamSchema.params,
      response: {
        200: {
          description: 'Game started successfully',
          type: 'object',
          properties: {
            id: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
            players: {
              type: 'array',
              items: { type: 'number' }
            },
            winner: { type: 'number', nullable: true },
            metadata: {
              type: 'object',
              additionalProperties: true,
              nullable: true
            },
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
        },
        400: {
          description: 'Bad request',
          type: 'object',
          properties: {
            error: { type: 'string' }
          }
        },
        404: {
          description: 'Game not found',
          type: 'object',
          properties: {
            error: { type: 'string' }
          }
        }
      }
    }
  }, gameController.startGame.bind(gameController));

  fastify.put('/:id/score', {
    schema: {
      description: 'Update game score',
      tags: ['games'],
      params: idParamSchema.params,
      body: {
        type: 'object',
        required: ['playerId'],
        properties: {
          playerId: { type: 'string' },
          increment: { type: 'number', default: 1 }
        }
      },
      response: {
        200: {
          description: 'Score updated',
          type: 'object',
          properties: {
            id: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
            players: {
              type: 'array',
              items: { type: 'number' }
            },
            winner: { type: 'number', nullable: true },
            metadata: {
              type: 'object',
              additionalProperties: true,
              nullable: true
            },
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
        },
        400: {
          description: 'Bad request',
          type: 'object',
          properties: {
            error: { type: 'string' }
          }
        },
        404: {
          description: 'Game not found',
          type: 'object',
          properties: {
            error: { type: 'string' }
          }
        }
      }
    }
  }, gameController.updateScore.bind(gameController));

  fastify.post('/:id/finish', {
    schema: {
      description: 'Finish a game',
      tags: ['games'],
      params: idParamSchema.params,
      body: {
        type: 'object',
        required: ['winnerId'],
        properties: {
          winnerId: { type: 'number' }
        }
      },
      response: {
        200: {
          description: 'Game finished',
          type: 'object',
          properties: {
            id: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            status: { type: 'string', enum: ['waiting', 'playing', 'finished'] },
            players: {
              type: 'array',
              items: { type: 'number' }
            },
            winner: { type: 'number' },
            metadata: {
              type: 'object',
              additionalProperties: true,
              nullable: true
            },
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
        },
        400: {
          description: 'Bad request',
          type: 'object',
          properties: {
            error: { type: 'string' }
          }
        },
        404: {
          description: 'Game not found',
          type: 'object',
          properties: {
            error: { type: 'string' }
          }
        }
      }
    }
  }, gameController.endGame.bind(gameController));
}
