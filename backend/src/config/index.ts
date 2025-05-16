import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import envPlugin from './env.plugin';
import swaggerPlugin from './swagger.plugin';

const configPlugins: FastifyPluginAsync = async (fastify) => {
  await fastify.register(envPlugin);
  await fastify.register(swaggerPlugin);
};

export default fp(configPlugins, { name: 'config-plugin' });

