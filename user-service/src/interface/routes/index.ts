import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import userRoutes from './userRoutes.js';
import healthRoutes from './healthRoutes.js';
import friendRoutes from './friendRoutes.js';
import BlockRoutes from './blockRoutes.js';

export default async function (fastify: FastifyInstance, options: FastifyPluginOptions) {
  console.log('DEBUG: Routes index function called');
  fastify.log.info('Routes index loaded via autoload');

  try {
    await fastify.register(userRoutes, { prefix: '/users' });
    fastify.log.info('User routes registered successfully');
    
    await fastify.register(healthRoutes, { prefix: '/health' });
    fastify.log.info('Health routes registered successfully');
    
    await fastify.register(friendRoutes, { prefix: '/friends'});
    fastify.log.info('Friend routes registered successfully');
    
    await fastify.register(BlockRoutes, { prefix: '/chat'});
    fastify.log.info('Block routes registered successfully');

    fastify.log.info('All routes registered manually from index');
  } catch (error: any) {
    fastify.log.error('Error registering routes:', error);
    throw error;
  }
}
