import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import healthRoutes from './healthRoutes.js';
import chatRoutes from './chatRoutes.js';

export default async function (fastify: FastifyInstance, _options: FastifyPluginOptions) {
  fastify.log.info('Routes index loaded via autoload');

  await fastify.register(healthRoutes, { prefix: '/health' });
  await fastify.register(chatRoutes, { prefix: '/chat' });
  fastify.log.info('All routes registered manually from index');
}
