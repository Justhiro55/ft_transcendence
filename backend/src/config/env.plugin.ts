import { FastifyPluginAsync } from 'fastify';
import fastifyEnv from '@fastify/env';
import fastifyPlugin from 'fastify-plugin';
import { schema } from './env.schema.js';
import { resolve } from 'path';
import envValidator from './env.validator.js';

const __dirname = import.meta.dirname;
const rootEnvPath = resolve(__dirname, '../../..', '.env');

const envConfigPlugin: FastifyPluginAsync = async (fastify) => {
  try {
    await fastify.register(fastifyEnv, {
      confKey: 'config',
      schema: schema,
      dotenv: {
        path: rootEnvPath,
        debug: process.env.NODE_ENV === 'development'
      }
    });

    fastify.log.info(`Environment variables loaded from: ${rootEnvPath} into fastify.config`);

    envValidator.validateRequiredEnv(fastify);
    envValidator.logEnvironment(fastify);
    fastify.decorate('getEnv', (key: string) => envValidator.getEnv(fastify, key));

  } catch (error: any) {
    fastify.log.error(`Failed to load environment: ${error.message}`);
    throw error;
  }
};

export default fastifyPlugin(envConfigPlugin, { name: 'env-config' });
