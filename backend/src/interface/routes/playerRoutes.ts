import { FastifyInstance } from 'fastify';
import { PlayerController } from '../controllers/PlayerController.js';

export const autoPrefix = '/auth';

const idPattern = '^[1-9][0-9]*$'; // Positive integer
const aliasPattern = '^[a-zA-Z0-9_]+$'; // Alphanumeric and underscore

const registerSchema = {
  schema: {
    body: {
      type: 'object',
      required: ['alias', 'password'],
      properties: {
        alias: { type: 'string', minLength: 3, maxLength: 20, pattern: aliasPattern },
        password: { type: 'string', minLength: 8 }
      }
    },
    response: {
      201: {
        type: 'object',
        properties: {
          message: { type: 'string' },
          alias: { type: 'string' },
          id: { type: 'number' }
        }
      },
      400: {
        type: 'object',
        properties: {
          error: { type: 'string' }
        }
      },
      409: {
        type: 'object',
        properties: {
          error: { type: 'string' }
        }
      }
    }
  }
};

const loginSchema = {
  schema: {
    body: {
      type: 'object',
      required: ['alias', 'password'],
      properties: {
        alias: { type: 'string' },
        password: { type: 'string' }
      }
    },
    response: {
      200: {
        type: 'object',
        properties: {
          token: { type: 'string' }
        }
      },
      400: {
        type: 'object',
        properties: {
          error: { type: 'string' }
        }
      },
      401: {
        type: 'object',
        properties: {
          error: { type: 'string' }
        }
      }
    }
  }
};

const getPlayerSchema = {
  schema: {
    params: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', pattern: idPattern }
      }
    },
    response: {
      200: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          alias: { type: 'string' },
          isTwoFactorEnabled: { type: 'boolean' }
        }
      }
    }
  }
};

const updatePlayerSchema = {
  schema: {
    params: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', pattern: idPattern }
      }
    },
    body: {
      type: 'object',
      minProperties: 1,
      properties: {
        alias: { type: 'string', minLength: 3, maxLength: 20, pattern: aliasPattern },
        isTwoFactorEnabled: { type: 'boolean' }
      }
    },
    response: {
      200: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          alias: { type: 'string' },
          isTwoFactorEnabled: { type: 'boolean' },
          message: { type: 'string' }
        }
      }
    }
  }
};

const deletePlayerSchema = {
  schema: {
    params: {
      type: 'object',
      required: ['id'],
      properties: {
        id: { type: 'string', pattern: idPattern }
      }
    },
    response: {
      200: {
        type: 'object',
        properties: {
          message: { type: 'string' },
          id: { type: 'number' }
        }
      }
    }
  }
};

const getAllPlayersSchema = {
  schema: {
    response: {
      200: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            alias: { type: 'string' },
            isTwoFactorEnabled: { type: 'boolean' }
          }
        }
      }
    }
  }
};

export default async function (fastify: FastifyInstance, options: any) {
  const playerController = new PlayerController(fastify);

  fastify.log.info('Registering auth routes...');

  fastify.post('/register', registerSchema, playerController.register.bind(playerController));
  fastify.post('/login', loginSchema, playerController.login.bind(playerController));

  // Protected routes
  fastify.get('/players/:id', {
    onRequest: [fastify.authenticate],
    ...getPlayerSchema
  }, playerController.getPlayerById.bind(playerController));

  fastify.get('/players', {
    onRequest: [fastify.authenticate],
    ...getAllPlayersSchema
  }, playerController.getAllPlayers.bind(playerController));

  fastify.put('/players/:id', {
    onRequest: [fastify.authenticate],
    ...updatePlayerSchema
  }, playerController.updatePlayer.bind(playerController));

  fastify.delete('/players/:id', {
    onRequest: [fastify.authenticate],
    ...deletePlayerSchema
  }, playerController.deletePlayer.bind(playerController));

  fastify.log.info('Auth (and player) routes registered successfully!');
}
