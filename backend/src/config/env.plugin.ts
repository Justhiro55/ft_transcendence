import { FastifyPluginAsync } from 'fastify';
import fastifyEnv from '@fastify/env';
import fastifyPlugin from 'fastify-plugin';
import { schema } from './env.schema.js';
import { resolve } from 'path';
import envValidator from './env.validator.js';

const __dirname = import.meta.dirname;
const rootEnvPath = resolve(__dirname, '../../..', '.env');

const envPlugin: FastifyPluginAsync = async (fastify) => {
  try {
    // 1. Load environment variables
    await fastify.register(fastifyEnv, {
      schema: schema,
      dotenv: {
        path: rootEnvPath,
        debug: true
      },
      data: process.env
    });

    fastify.log.info(`Environment variables loaded from: ${rootEnvPath}`);

    // 2. Validate required environment variables
    envValidator.validateRequiredEnv(fastify);

    // 3. Log environment variables (with sensitive info masked)
    envValidator.logEnvironment(fastify);

    // 4. Register environment helper function
    fastify.decorate('getEnv', (key: string) => envValidator.getEnv(fastify, key));

  } catch (error: any) {
    fastify.log.error(`Failed to load environment: ${error.message}`);
    throw error;
  }
};

export default fastifyPlugin(envPlugin, { name: 'env-config' });
