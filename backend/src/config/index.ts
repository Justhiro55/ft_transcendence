import { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import envPlugin from './env.plugin.js';
import swaggerPlugin from './swagger.plugin.js';
import vaultPlugin from './vault.plugin.js';

const configPlugins: FastifyPluginAsync = async (fastify) => {
  // 1. Load environment variables (must run before other plugins)
  await fastify.register(envPlugin);

  // 2. Optional plugins (depend on environment variables)
  await fastify.register(vaultPlugin);
  await fastify.register(swaggerPlugin);
};

export default fp(configPlugins, { name: 'config-plugin' });

