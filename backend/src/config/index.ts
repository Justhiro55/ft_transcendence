import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import envPlugin from './env.plugin.js';
import swaggerPlugin from './swagger.plugin.js';
import vaultPlugin from './vault.plugin.js';

const configPlugins: FastifyPluginAsync = async (fastify) => {
  await fastify.register(envPlugin);
  await fastify.register(vaultPlugin);
  await fastify.register(swaggerPlugin);
};

export default fp(configPlugins, { name: 'config-plugin' });
