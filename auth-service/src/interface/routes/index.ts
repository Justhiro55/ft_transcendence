import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import playerRoutes from './playerRoutes';

export default async function (fastify: FastifyInstance, options: FastifyPluginOptions) {
  fastify.log.info('Routes index loaded via autoload');

  await fastify.register(playerRoutes, { prefix: '/players' });

  fastify.log.info('All routes registered manually from index');
}
