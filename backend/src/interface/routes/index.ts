import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import userRoutes from './userRoutes.js';
import playerRoutes from './playerRoutes.js';
import healthRoutes from './healthRoutes.js';
import gameRoutes from './gameRoutes.js';
import tournamentRoutes from './tournamentRoutes.js';

export default async function (fastify: FastifyInstance, options: FastifyPluginOptions) {
  fastify.log.info('Routes index loaded via autoload');

  await fastify.register(userRoutes, { prefix: '/users' });
  await fastify.register(playerRoutes, { prefix: '/players' });
  await fastify.register(healthRoutes, { prefix: '/health' });
  await fastify.register(gameRoutes, { prefix: '/games' });
  await fastify.register(tournamentRoutes, { prefix: '/tournaments' });

  fastify.log.info('All routes registered manually from index');
}
