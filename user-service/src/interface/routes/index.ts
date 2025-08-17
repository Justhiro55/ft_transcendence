import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import userRoutes from './userRoutes.js';
import healthRoutes from './healthRoutes.js';

export default async function (fastify: FastifyInstance, options: FastifyPluginOptions) {
  fastify.log.info('Routes index loaded via autoload');

  await fastify.register(userRoutes, { prefix: '/users' });
  await fastify.register(healthRoutes, { prefix: '/health' });

  fastify.log.info('All routes registered manually from index');
}
