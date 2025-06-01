import { FastifyInstance } from 'fastify';
import { PlayerController } from '../controllers/PlayerController.js';
import {
  registerSchema,
  loginSchema,
  getPlayerSchema,
  updatePlayerSchema,
  deletePlayerSchema,
  getAllPlayersSchema
} from '../schemas/playerSchemas.js';

export const autoPrefix = '/players';

export default async function (fastify: FastifyInstance, options: any) {
  const playerController = fastify.diContainer.resolve('playerController');

  fastify.log.info('Registering player routes...');

  fastify.post('/register', { schema: registerSchema }, playerController.register.bind(playerController));
  fastify.post('/login', { schema: loginSchema }, playerController.login.bind(playerController));

  fastify.get('/:id', {
    onRequest: [fastify.authenticate],
    schema: getPlayerSchema
  }, playerController.getPlayerById.bind(playerController));

  fastify.get('/', {
    onRequest: [fastify.authenticate],
    schema: getAllPlayersSchema
  }, playerController.getAllPlayers.bind(playerController));

  fastify.put('/:id', {
    onRequest: [fastify.authenticate],
    schema: updatePlayerSchema
  }, playerController.updatePlayer.bind(playerController));

  fastify.delete('/:id', {
    onRequest: [fastify.authenticate],
    schema: deletePlayerSchema
  }, playerController.deletePlayer.bind(playerController));

  fastify.log.info('Player routes registered successfully!');
}
