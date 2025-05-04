import { FastifyPluginAsync } from 'fastify';
import envPlugin from './env.plugin';

const configPlugins: FastifyPluginAsync = async (fastify) => {
  // Load environment variables
  await fastify.register(envPlugin);
};

export default configPlugins;

