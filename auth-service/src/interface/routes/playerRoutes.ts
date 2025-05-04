import { FastifyInstance } from 'fastify';
import { PlayerController } from '../controllers/PlayerController';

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

export default async function (fastify: FastifyInstance, options: any) {
  const playerController = new PlayerController();

  fastify.log.info('Registering player routes...');

  fastify.post('/', postPlayerSchema, playerController.registerPlayer.bind(playerController));

  fastify.get('/:id', getPlayerSchema, playerController.getPlayerById.bind(playerController));

  fastify.log.info('Player routes registered successfully!');
}
