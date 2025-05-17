import { FastifyInstance } from 'fastify';
import { PlayerController } from '../controllers/PlayerController.js';

export const autoPrefix = '/players';


const postPlayerSchema = {
  schema: {
    body: {
      type: 'object',
      required: ['alias'],
      properties: {
        alias: { type: 'string' }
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
        id: { type: 'string' }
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
        id: { type: 'string' }
      }
    },
    body: {
      type: 'object',
      properties: {
        alias: { type: 'string' },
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
        id: { type: 'string' }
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
  const playerController = new PlayerController();

  fastify.log.info('Registering player routes...');

  fastify.post('/', postPlayerSchema, playerController.registerPlayer.bind(playerController));

  fastify.get('/:id', getPlayerSchema, playerController.getPlayerById.bind(playerController));

  fastify.get('/', getAllPlayersSchema, playerController.getAllPlayers.bind(playerController));

  fastify.put('/:id', updatePlayerSchema, playerController.updatePlayer.bind(playerController));

  fastify.delete('/:id', deletePlayerSchema, playerController.deletePlayer.bind(playerController));

  fastify.log.info('Player routes registered successfully!');
}
