import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import playerRoutes from './playerRoutes.js';
import healthRoutes from './healthRoutes.js';

export default async function (fastify: FastifyInstance, options: FastifyPluginOptions) {
  fastify.log.info('Routes index loaded via autoload');

  await fastify.register(playerRoutes, { prefix: '/players' });
  await fastify.register(healthRoutes, { prefix: '/health' });

  fastify.log.info('All routes registered manually from index');
}
