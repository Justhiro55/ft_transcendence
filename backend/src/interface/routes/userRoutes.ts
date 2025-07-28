import { FastifyInstance } from 'fastify';
import { UserController } from '../controllers/UserController.js';
import {
  registerSchema,
  loginSchema,
  getUserProfileSchema,
  updateUserProfileSchema,
  getMyPlayersSchema,
  loginWithGoogleSchema,
  connectAccountSchema
} from '../schemas/userSchemas.js';

// export const autoPrefix = '/users';

export default async function (fastify: FastifyInstance, options: any) {
  const userController = fastify.diContainer.resolve('userController');

  fastify.log.info('Registering user routes...');

  fastify.post('/register', { schema: registerSchema }, userController.register.bind(userController));
  fastify.post('/login', { schema: loginSchema }, userController.login.bind(userController));
  fastify.post('/loginWithGoogle', {schema: loginWithGoogleSchema }, userController.loginWithGoogle.bind(userController));
  fastify.put('/connectAccountWithGoogle', {schema: connectAccountSchema }, userController.connectAccountWithGoogle.bind(userController));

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

  // Get user profile by ID (for viewing other users' profiles)
  fastify.get('/:userId/profile', {
    onRequest: [fastify.authenticate],
    schema: {
      params: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'string', pattern: '^[0-9]+$' }
        }
      }
    }
  }, userController.getUserProfile.bind(userController));

  // Update user profile
  fastify.put('/me/profile', {
    onRequest: [fastify.authenticate],
    schema: {
      body: {
        type: 'object',
        properties: {
          displayName: { type: 'string', maxLength: 50 },
          avatar: { type: 'string', maxLength: 255 }
        }
      }
    }
  }, userController.updateUserProfile.bind(userController));

  // Search users for friends
  fastify.get('/search', {
    onRequest: [fastify.authenticate],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          q: { type: 'string', minLength: 1 },
          limit: { type: 'number', minimum: 1, maximum: 100 },
          offset: { type: 'number', minimum: 0 }
        },
        required: ['q']
      }
    }
  }, userController.searchUsers.bind(userController));

  // Get all users (supports both / and /all endpoints for compatibility)
  fastify.get('/', {
    onRequest: [fastify.authenticate],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', minimum: 1, maximum: 100, default: 50 },
          offset: { type: 'number', minimum: 0, default: 0 }
        }
      }
    }
  }, userController.getAllUsers.bind(userController));

  // Alternative endpoint for getAllUsers (backward compatibility)
  fastify.get('/all', {
    onRequest: [fastify.authenticate],
    schema: {
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', minimum: 1, maximum: 100, default: 50 },
          offset: { type: 'number', minimum: 0, default: 0 }
        }
      }
    }
  }, userController.getAllUsers.bind(userController));


  fastify.log.info('User routes registered successfully!');
}
