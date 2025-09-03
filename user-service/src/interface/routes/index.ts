import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import userRoutes from './userRoutes.js';
import healthRoutes from './healthRoutes.js';
import friendRoutes from './friendRoutes.js';
import BlockRoutes from './blockRoutes.js';

export default async function (fastify: FastifyInstance, options: FastifyPluginOptions) {
  fastify.log.info('Routes index loaded via autoload');

  await fastify.register(userRoutes, { prefix: '/users' });
  await fastify.register(healthRoutes, { prefix: '/health' });
  await fastify.register(friendRoutes, { prefix: '/friends'});
  await fastify.register(BlockRoutes, { prefix: '/chat'});

  fastify.log.info('All routes registered manually from index');
}
