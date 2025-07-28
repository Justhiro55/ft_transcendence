import { FastifyInstance } from 'fastify';
import { UserController } from '../controllers/UserController.js';
import {
  registerSchema,
  loginSchema,
  getUserProfileSchema,
  updateUserProfileSchema,
  getMyPlayersSchema
} from '../schemas/userSchemas.js';

// export const autoPrefix = '/users';

export default async function (fastify: FastifyInstance, options: any) {
  const userController = fastify.diContainer.resolve('userController');

  fastify.log.info('Registering user routes...');

  fastify.post('/register', { schema: registerSchema }, userController.register.bind(userController));
  fastify.post('/login', { schema: loginSchema }, userController.login.bind(userController));

  fastify.get('/profile', {
    onRequest: [fastify.authenticate],
    schema: getUserProfileSchema
  }, userController.getProfile.bind(userController));

  fastify.put('/profile', {
    onRequest: [fastify.authenticate],
    schema: updateUserProfileSchema
  }, userController.updateProfile.bind(userController));

  fastify.get('/me/players', {
    onRequest: [fastify.authenticate],
    schema: getMyPlayersSchema
  }, userController.getMyPlayers.bind(userController));

  fastify.get('/search', {
    onRequest: [fastify.authenticate]
  }, userController.searchUsers.bind(userController));

  fastify.get('/all', {
    onRequest: [fastify.authenticate]
  }, userController.getAllUsers.bind(userController));

  fastify.log.info('User routes registered successfully!');
}
